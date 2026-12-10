"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getViewer, type Viewer } from "@/lib/auth/session";
import { db, id, nowIso, persist } from "@/lib/data/store";
import { providerFor } from "@/lib/payments";
import { matchMandates } from "@/lib/domain/finance";
import { canTrade, isDealRoomEligible, isListedSupplier } from "@/lib/domain/access";
import { audit, sendMessage } from "@/lib/chat/service";
import type { Currency, DocumentRec, FinanceInstrument, MemberRole } from "@/lib/domain/types";

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function need(): Promise<Viewer & { company: NonNullable<Viewer["company"]> }> {
  const v = await getViewer();
  if (!v || !v.company) throw new Error("auth");
  return v as Viewer & { company: NonNullable<Viewer["company"]> };
}
const wrap = async <T extends { ok: boolean }>(fn: () => Promise<T>): Promise<T | { ok: false; error: string }> => {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "error" };
  }
};

/* ───────── Onboarding ───────── */

const companySchema = z.object({
  legalName: z.string().trim().min(2).max(160),
  city: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1200),
  registrationNumber: z.string().trim().max(60).optional(),
  taxId: z.string().trim().max(60).optional(),
  monthlyCapacity: z.string().trim().max(60).optional(),
  categories: z.array(z.string()).max(9),
});

export async function saveRolesAction(roles: MemberRole[]): Promise<R> {
  return wrap(async () => {
    const v = await need();
    if (!roles.length) return { ok: false, error: "roles" };
    // After approval, new trading roles need a fresh staff review (joining the Academy does not)
    const approved = v.membership?.approvedAt && roles.some((r) => r !== "trainee" && !v.company.roles.includes(r));
    if (approved) return { ok: false, error: "review" };
    v.company.roles = [...new Set(roles)];
    persist();
    return { ok: true };
  });
}

export async function saveCompanyAction(input: z.infer<typeof companySchema>): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const p = companySchema.safeParse(input);
    if (!p.success) return { ok: false, error: p.error.issues[0]?.path[0]?.toString() ?? "invalid" };
    Object.assign(v.company, { legalName: p.data.legalName, city: p.data.city, description: p.data.description, monthlyCapacity: p.data.monthlyCapacity, categories: p.data.categories });
    persist();
    return { ok: true };
  });
}

export async function choosePlanAction(planId: string): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const d = db();
    if (!d.plans.some((p) => p.id === planId && p.period !== "free")) return { ok: false, error: "plan" };
    const existing = d.memberships.find((m) => m.companyId === v.company.id && !m.paid);
    if (existing) existing.planId = planId;
    else d.memberships.push({ id: id("m"), companyId: v.company.id, planId, paid: false, createdAt: nowIso() });
    persist();
    return { ok: true };
  });
}

/** Test-mode checkout. Marks the membership paid but NOT approved: staff approval is still required. */
export async function payTestModeAction(currency: Currency): Promise<R<{ simulated: boolean; checkoutUrl: string | null; provider: string }>> {
  return wrap(async () => {
    const v = await need();
    const d = db();
    const m = [...d.memberships].reverse().find((x) => x.companyId === v.company.id);
    if (!m) return { ok: false, error: "no_plan" };
    const plan = d.plans.find((p) => p.id === m.planId)!;
    const amount = (currency === "XAF" ? plan.priceXaf : currency === "USD" ? plan.priceUsd : plan.priceEur) ?? 0;
    const provider = providerFor(currency);
    const reference = `ata_test_${m.id}_${Date.now()}`;
    const session = await provider.createCheckout({ amount, currency, reference, description: `ATA Trade Hub · ${plan.id}`, customerEmail: v.user.email });
    d.payments.unshift({ id: id("pay"), companyId: v.company.id, membershipId: m.id, provider: provider.id, providerRef: reference, amount, currency, status: session.simulated ? "succeeded" : "pending", testMode: true, createdAt: nowIso() });
    if (session.simulated) {
      m.paid = true;
      if (v.company.state === "registered") v.company.state = "pending";
    }
    persist();
    revalidatePath("/", "layout");
    return { ok: true, simulated: session.simulated, checkoutUrl: session.checkoutUrl, provider: provider.id };
  });
}

const DOC_KINDS = ["business_registration", "tax_id", "proof_of_address", "certificate", "compliance", "facility_photos"] as const;

export async function uploadDocumentAction(form: FormData): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const kind = String(form.get("kind")) as DocumentRec["kind"];
    const file = form.get("file");
    if (!DOC_KINDS.includes(kind as (typeof DOC_KINDS)[number])) return { ok: false, error: "kind" };
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "file" };
    if (file.size > 10_000_000) return { ok: false, error: "size" };
    if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(file.type)) return { ok: false, error: "type" };
    const expires = String(form.get("expiresAt") ?? "") || undefined;
    // Demo mode keeps metadata only. With Supabase, the file goes to the private "documents" bucket under <company_id>/.
    const d = db();
    d.documents.push({ id: id("d"), companyId: v.company.id, kind, fileName: file.name.slice(0, 120), expiresAt: expires, status: "pending", createdAt: nowIso() });
    if (!d.verificationRequests.some((r) => r.companyId === v.company.id && (r.status === "submitted" || r.status === "in_review"))) {
      d.verificationRequests.push({ id: id("vr"), companyId: v.company.id, targetLevel: Math.min(4, v.company.verificationLevel + 1) as 2 | 3 | 4, status: "submitted", createdAt: nowIso() });
    }
    persist();
    revalidatePath("/onboarding");
    return { ok: true };
  });
}

/* ───────── Academy ───────── */

export async function enrolAction(cohortId: string): Promise<R> {
  return wrap(async () => {
    const v = await getViewer();
    if (!v) return { ok: false, error: "auth" };
    const d = db();
    const c = d.cohorts.find((x) => x.id === cohortId);
    if (!c) return { ok: false, error: "cohort" };
    if (c.seatsTaken >= c.seats) return { ok: false, error: "full" };
    if (d.enrolments.some((e) => e.cohortId === cohortId && e.userId === v.user.id)) return { ok: true };
    d.enrolments.push({ id: id("en"), cohortId, userId: v.user.id, completedModules: [], createdAt: nowIso() });
    c.seatsTaken += 1;
    if (v.company && !v.company.roles.includes("trainee")) v.company.roles.push("trainee");
    persist();
    return { ok: true };
  });
}

export async function completeModuleAction(enrolmentId: string, moduleId: string): Promise<R<{ ready: boolean }>> {
  return wrap(async () => {
    const v = await getViewer();
    if (!v) return { ok: false, error: "auth" };
    const d = db();
    const e = d.enrolments.find((x) => x.id === enrolmentId && x.userId === v.user.id);
    if (!e) return { ok: false, error: "not_found" };
    if (!d.modules.some((m) => m.id === moduleId)) return { ok: false, error: "module" };
    if (!e.completedModules.includes(moduleId)) e.completedModules.push(moduleId);
    // Finishing the modules only makes the trainee ready for the final assessment;
    // staff issue the certificate (issueCertificateAction).
    const ready = !e.certificateSerial && e.completedModules.length >= d.modules.length;
    persist();
    revalidatePath("/dashboard/academy");
    return { ok: true, ready };
  });
}

/* ───────── Supplier ───────── */

const productSchema = z.object({
  name: z.string().trim().min(3).max(120),
  categoryId: z.string(),
  description: z.string().trim().max(1000),
  hsCode: z.string().trim().regex(/^\d{4}(\.\d{2}){0,2}$/),
  availableVolume: z.string().trim().min(1).max(60),
  moq: z.string().trim().min(1).max(60),
  certifications: z.string().max(300),
});

export async function addProductAction(input: z.infer<typeof productSchema>): Promise<R> {
  return wrap(async () => {
    const v = await need();
    if (!isListedSupplier(v.company)) return { ok: false, error: "level" }; // Level 2+ and active only
    const p = productSchema.safeParse(input);
    if (!p.success) return { ok: false, error: p.error.issues[0]?.path[0]?.toString() ?? "invalid" };
    db().products.unshift({
      id: id("p"), companyId: v.company.id, categoryId: p.data.categoryId, name: p.data.name, description: p.data.description, originCountry: v.company.country,
      hsCode: p.data.hsCode, availableVolume: p.data.availableVolume, moq: p.data.moq, certifications: p.data.certifications.split(",").map((s) => s.trim()).filter(Boolean),
      image: p.data.categoryId, published: true, createdAt: nowIso(),
    });
    if (!v.company.categories.includes(p.data.categoryId)) v.company.categories.push(p.data.categoryId);
    persist();
    revalidatePath("/dashboard/supplier");
    return { ok: true };
  });
}

export async function sendQuoteAction(input: { rfqId: string; unitPrice: number; currency: Currency; incoterm: string; leadTimeDays: number; notes: string }): Promise<R> {
  return wrap(async () => {
    const v = await need();
    if (!v.canTrade || !isListedSupplier(v.company)) return { ok: false, error: "gate" };
    const d = db();
    const rfq = d.rfqs.find((r) => r.id === input.rfqId && r.status === "open");
    if (!rfq) return { ok: false, error: "not_found" };
    const q = { id: id("q"), rfqId: rfq.id, supplierCompanyId: v.company.id, unitPrice: Math.max(0, input.unitPrice), currency: input.currency, unit: "MT", incoterm: input.incoterm.slice(0, 40), leadTimeDays: Math.max(0, Math.round(input.leadTimeDays)), notes: input.notes.slice(0, 500), createdAt: nowIso() };
    d.quotes.push(q);
    let t = rfq.threadId ? d.threads.find((x) => x.id === rfq.threadId) : undefined;
    if (!t) {
      t = { id: id("t"), kind: "rfq", subject: `RFQ: ${rfq.title}`, participantCompanyIds: [rfq.buyerCompanyId], rfqId: rfq.id, frozen: false, createdAt: nowIso(), lastMessageAt: nowIso(), readAt: {} };
      d.threads.push(t);
      rfq.threadId = t.id;
    }
    if (!t.participantCompanyIds.includes(v.company.id)) t.participantCompanyIds.push(v.company.id);
    persist();
    sendMessage(v, { threadId: t.id, body: "", kind: "quote", payload: { quoteId: q.id, product: rfq.title, quantity: rfq.quantity, incoterm: q.incoterm, price: q.unitPrice || null, currency: q.currency, leadTimeDays: q.leadTimeDays } });
    revalidatePath("/dashboard/supplier");
    return { ok: true };
  });
}

/* ───────── Buyer ───────── */

const rfqSchema = z.object({
  title: z.string().trim().min(5).max(140),
  categoryId: z.string(),
  details: z.string().trim().max(2000),
  quantity: z.string().trim().min(1).max(60),
  incoterm: z.string().trim().max(40),
  destination: z.string().trim().min(2).max(80),
  closesInDays: z.number().int().min(3).max(90),
});

export async function createRfqAction(input: z.infer<typeof rfqSchema>): Promise<R<{ id: string }>> {
  return wrap(async () => {
    const v = await need();
    if (!v.canTrade) return { ok: false, error: "gate" };
    const p = rfqSchema.safeParse(input);
    if (!p.success) return { ok: false, error: p.error.issues[0]?.path[0]?.toString() ?? "invalid" };
    const r = { id: id("rfq"), buyerCompanyId: v.company.id, categoryId: p.data.categoryId, title: p.data.title, details: p.data.details, quantity: p.data.quantity, incoterm: p.data.incoterm, destination: p.data.destination, closesAt: new Date(Date.now() + p.data.closesInDays * 864e5).toISOString().slice(0, 10), status: "open" as const, createdAt: nowIso() };
    const d = db();
    d.rfqs.unshift(r);
    // Notify suppliers in the category (title only)
    const supplierUsers = d.users.filter((u) => d.companies.some((c) => c.id === u.companyId && isListedSupplier(c) && c.categories.includes(r.categoryId)));
    for (const u of supplierUsers) d.notifications.unshift({ id: id("n"), userId: u.id, kind: "rfq", title: "New buyer request in your category", link: "/dashboard/supplier?tab=rfqs", createdAt: nowIso() });
    persist();
    revalidatePath("/dashboard/buyer");
    return { ok: true, id: r.id };
  });
}

export async function toggleSaveSupplierAction(companyId: string): Promise<R<{ saved: boolean }>> {
  return wrap(async () => {
    const v = await need();
    if (!v.canTrade) return { ok: false, error: "gate" };
    const d = db();
    const i = d.savedSuppliers.findIndex((s) => s.userId === v.user.id && s.companyId === companyId);
    if (i >= 0) d.savedSuppliers.splice(i, 1);
    else d.savedSuppliers.push({ userId: v.user.id, companyId });
    persist();
    return { ok: true, saved: i < 0 };
  });
}

/** Buyer accepts a quote: opens a Deal Room (contact details unmask from here). */
export async function acceptQuoteAction(quoteId: string): Promise<R<{ threadId: string }>> {
  return wrap(async () => {
    const v = await need();
    const d = db();
    const q = d.quotes.find((x) => x.id === quoteId);
    const rfq = q && d.rfqs.find((r) => r.id === q.rfqId && r.buyerCompanyId === v.company.id);
    if (!q || !rfq || !v.canTrade) return { ok: false, error: "not_found" };
    rfq.status = "awarded";
    const t = { id: id("t"), kind: "deal_room" as const, subject: `Deal Room: ${rfq.title}`, participantCompanyIds: [v.company.id, q.supplierCompanyId], rfqId: rfq.id, frozen: false, createdAt: nowIso(), lastMessageAt: nowIso(), readAt: {} };
    d.threads.push(t);
    const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    d.dealRooms.push({ id: id("dr"), threadId: t.id, buyerCompanyId: v.company.id, supplierCompanyId: q.supplierCompanyId, contractValueUsd: 0, productSummary: `${rfq.title} · ${rfq.quantity}`, stage: "contract", createdAt: nowIso(), milestones: [
      { id: id("ms"), label: "contract", dueOn: day(7) }, { id: id("ms"), label: "samples", dueOn: day(14) }, { id: id("ms"), label: "inspection", dueOn: day(28) }, { id: id("ms"), label: "shipment", dueOn: day(45) }, { id: id("ms"), label: "delivery", dueOn: day(75) },
    ] });
    persist();
    return { ok: true, threadId: t.id };
  });
}

/* ───────── Deal Room & finance ───────── */

/** Deal packs hold KYC data: only active, paid and staff-approved financiers may receive them. */
function approvedFinancier(companyId: string) {
  const d = db();
  const c = d.companies.find((x) => x.id === companyId);
  return Boolean(c?.roles.includes("financier")) && canTrade(c, [...d.memberships].reverse().find((m) => m.companyId === companyId));
}


const financeSchema = z.object({ dealRoomId: z.string(), instrument: z.enum(["pre_export", "invoice_discounting", "letter_of_credit", "import_inventory", "guarantee_insurance"]), amountUsd: z.number().min(1000).max(50_000_000), consent: z.literal(true) });

/**
 * Builds a deal pack and routes it ONLY to banks whose mandate matches, with consent.
 * Opens one Finance thread per matched financier.
 */
export async function requestFinanceAction(input: z.infer<typeof financeSchema>): Promise<R<{ matched: number }>> {
  return wrap(async () => {
    const v = await need();
    const p = financeSchema.safeParse(input);
    if (!p.success) return { ok: false, error: "consent" };
    const d = db();
    const dr = d.dealRooms.find((x) => x.id === p.data.dealRoomId && (x.buyerCompanyId === v.company.id || x.supplierCompanyId === v.company.id));
    if (!dr || !v.canTrade) return { ok: false, error: "not_found" };
    const supplier = d.companies.find((c) => c.id === dr.supplierCompanyId)!;
    const sector = supplier.categories[0] ?? "other";
    const requester = v.company;
    if (requester.roles.includes("supplier") && !isDealRoomEligible(requester) && requester.verificationLevel < 3) return { ok: false, error: "eligibility" };
    const ask = { instrument: p.data.instrument as FinanceInstrument, amountUsd: p.data.amountUsd, sector, country: supplier.country };
    const matches = matchMandates(d.mandates.filter((m) => approvedFinancier(m.financierCompanyId)), ask, requester.roles.includes("supplier") ? requester : supplier);
    const thread = d.threads.find((t) => t.id === dr.threadId);
    const dealPack = {
      kyc: { legalName: requester.legalName, country: requester.country, verificationLevel: requester.verificationLevel, ataCertified: requester.verificationLevel === 4, checkedAt: requester.verificationCheckedAt },
      deal: { summary: dr.productSummary, stage: dr.stage, milestones: dr.milestones },
      messages: d.messages.filter((m) => m.threadId === thread?.id).length,
      tradeHistory: { dealRooms: d.dealRooms.filter((x) => x.buyerCompanyId === requester.id || x.supplierCompanyId === requester.id).length },
    };
    const fr = { id: id("fr"), dealRoomId: dr.id, requesterCompanyId: requester.id, instrument: ask.instrument, amountUsd: ask.amountUsd, sector, country: ask.country, consentAt: nowIso(), recipientFinancierIds: matches.map((m) => m.financierCompanyId), dealPack, createdAt: nowIso() };
    d.financeRequests.unshift(fr);
    for (const m of matches) {
      d.threads.push({ id: id("t"), kind: "finance", subject: `Finance: ${dr.productSummary}`, participantCompanyIds: [requester.id, m.financierCompanyId], frozen: false, createdAt: nowIso(), lastMessageAt: nowIso(), readAt: {}, consentAt: fr.consentAt, rfqId: fr.id });
      for (const u of d.users.filter((x) => x.companyId === m.financierCompanyId)) d.notifications.unshift({ id: id("n"), userId: u.id, kind: "finance", title: "A deal pack matching your mandate is available", link: "/dashboard/financier", createdAt: nowIso() });
    }
    audit(v.user.id, "finance.request", "finance_request", fr.id, { matched: matches.length });
    persist();
    return { ok: true, matched: matches.length };
  });
}

export async function sendOfferAction(input: { requestId: string; amountUsd: number; ratePct: number; tenorDays: number; terms: string }): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const d = db();
    const fr = d.financeRequests.find((x) => x.id === input.requestId);
    if (!fr || !v.canTrade || !fr.recipientFinancierIds.includes(v.company.id)) return { ok: false, error: "not_found" };
    const offer = { id: id("fo"), requestId: fr.id, financierCompanyId: v.company.id, amountUsd: Math.max(0, input.amountUsd), ratePct: input.ratePct, tenorDays: Math.round(input.tenorDays), terms: input.terms.slice(0, 1000), status: "sent" as const, createdAt: nowIso() };
    d.financeOffers.unshift(offer);
    const t = d.threads.find((x) => x.kind === "finance" && x.rfqId === fr.id && x.participantCompanyIds.includes(v.company.id));
    persist();
    if (t) sendMessage(v, { threadId: t.id, body: "", kind: "quote", payload: { offerId: offer.id, product: `Finance offer · ${fr.instrument}`, price: offer.amountUsd, currency: "USD", rate: offer.ratePct, tenor: offer.tenorDays, terms: offer.terms } });
    return { ok: true };
  });
}

export async function decideOfferAction(offerId: string, accept: boolean): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const d = db();
    const o = d.financeOffers.find((x) => x.id === offerId);
    const fr = o && d.financeRequests.find((x) => x.id === o.requestId && x.requesterCompanyId === v.company.id);
    if (!o || !fr) return { ok: false, error: "not_found" };
    o.status = accept ? "accepted" : "declined";
    if (accept) for (const other of d.financeOffers.filter((x) => x.requestId === fr.id && x.id !== o.id && x.status === "sent")) other.status = "declined";
    audit(v.user.id, accept ? "finance.offer.accept" : "finance.offer.decline", "finance_offer", o.id);
    persist();
    return { ok: true };
  });
}

const mandateSchema = z.object({ minAmountUsd: z.number().min(0), maxAmountUsd: z.number().min(1), sectors: z.array(z.string()), countries: z.array(z.string()), instruments: z.array(z.string()).min(1), minVerificationLevel: z.number().int().min(2).max(4), requiresAtaCertificate: z.boolean(), riskNotes: z.string().max(500) });

export async function saveMandateAction(input: z.infer<typeof mandateSchema>): Promise<R> {
  return wrap(async () => {
    const v = await need();
    if (!v.company.roles.includes("financier") || !v.canTrade) return { ok: false, error: "role" }; // approved financiers only
    const p = mandateSchema.safeParse(input);
    if (!p.success || p.data.minAmountUsd > p.data.maxAmountUsd) return { ok: false, error: "invalid" };
    const d = db();
    const existing = d.mandates.find((m) => m.financierCompanyId === v.company.id);
    const data = { ...p.data, instruments: p.data.instruments as FinanceInstrument[], minVerificationLevel: p.data.minVerificationLevel as 2 | 3 | 4 };
    if (existing) Object.assign(existing, data);
    else d.mandates.push({ id: id("fm"), financierCompanyId: v.company.id, active: true, ...data });
    persist();
    revalidatePath("/dashboard/financier");
    return { ok: true };
  });
}

export async function toggleMilestoneAction(dealRoomId: string, milestoneId: string): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const dr = db().dealRooms.find((x) => x.id === dealRoomId && (x.buyerCompanyId === v.company.id || x.supplierCompanyId === v.company.id));
    const ms = dr?.milestones.find((m) => m.id === milestoneId);
    if (!ms) return { ok: false, error: "not_found" };
    ms.doneAt = ms.doneAt ? undefined : nowIso();
    persist();
    return { ok: true };
  });
}

/* ───────── Services ───────── */

export async function requestServiceAction(input: { providerCompanyId: string; mode: string; details: string }): Promise<R> {
  return wrap(async () => {
    const v = await need();
    if (!v.canTrade) return { ok: false, error: "gate" };
    const provider = db().companies.find((c) => c.id === input.providerCompanyId && c.state === "active" && c.roles.includes("service_provider"));
    if (!provider || provider.id === v.company.id || input.details.trim().length < 5) return { ok: false, error: "invalid" };
    for (const u of db().users.filter((x) => x.companyId === provider.id)) db().notifications.unshift({ id: id("n"), userId: u.id, kind: "rfq", title: "New service request", link: "/dashboard/provider", createdAt: nowIso() });
    db().serviceRequests.unshift({ id: id("sr"), providerCompanyId: input.providerCompanyId, requesterCompanyId: v.company.id, mode: input.mode.slice(0, 30), details: input.details.slice(0, 600), status: "requested", createdAt: nowIso() });
    persist();
    return { ok: true };
  });
}

export async function updateServiceRequestAction(requestId: string, status: "quoted" | "booked" | "completed"): Promise<R> {
  return wrap(async () => {
    const v = await need();
    const r = db().serviceRequests.find((x) => x.id === requestId && x.providerCompanyId === v.company.id);
    if (!r) return { ok: false, error: "not_found" };
    r.status = status;
    persist();
    revalidatePath("/dashboard/provider");
    return { ok: true };
  });
}

export async function markNotificationsReadAction(): Promise<R> {
  return wrap(async () => {
    const v = await getViewer();
    if (!v) return { ok: false, error: "auth" };
    for (const n of db().notifications.filter((x) => x.userId === v.user.id && !x.readAt)) n.readAt = nowIso();
    persist();
    revalidatePath("/notifications");
    return { ok: true };
  });
}

export async function updateSettingsAction(input: { fullName: string; locale: "en" | "fr" }): Promise<R> {
  return wrap(async () => {
    const v = await getViewer();
    if (!v) return { ok: false, error: "auth" };
    v.user.fullName = input.fullName.trim().slice(0, 120) || v.user.fullName;
    v.user.locale = input.locale === "fr" ? "fr" : "en";
    persist();
    return { ok: true };
  });
}
