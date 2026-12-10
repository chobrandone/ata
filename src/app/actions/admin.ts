"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getViewer } from "@/lib/auth/session";
import { db, id, nowIso, persist } from "@/lib/data/store";
import { audit } from "@/lib/chat/service";
import { attainableLevel, missingUpTo, applyExpiry } from "@/lib/domain/verification";
import type { Company, StaffRole, VerificationLevel } from "@/lib/domain/types";

type R = { ok: true } | { ok: false; error: string };

async function staff(...roles: StaffRole[]) {
  const v = await getViewer();
  if (!v?.isStaff) throw new Error("forbidden");
  if (roles.length && v.user.staffRole !== "admin" && !roles.includes(v.user.staffRole!)) throw new Error("forbidden");
  return v;
}
const run = async (fn: () => Promise<void>): Promise<R> => {
  try {
    await fn();
    persist();
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "error" };
  }
};

/** Raise an active member to the level its evidence supports (never lowers, never applies to unapproved members). */
function upgradeFromEvidence(c: Company) {
  if (c.state !== "active" || c.verificationLevel < 2 || c.badgePaused) return;
  const next = attainableLevel(c, db());
  if (next > c.verificationLevel) {
    c.verificationLevel = next;
    c.verificationCheckedAt = nowIso();
  }
}

/**
 * Approve an application. Needs a paid plan AND reviewed evidence for the requested
 * level; the granted level is worked out from that evidence, not chosen by hand.
 */
export async function approveMemberAction(companyId: string): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    const c = d.companies.find((x) => x.id === companyId);
    if (!c) throw new Error("not_found");
    const m = [...d.memberships].reverse().find((x) => x.companyId === companyId);
    if (!m?.paid) throw new Error("unpaid"); // approval needs a paid plan; payment alone is not enough either
    const request = d.verificationRequests.find((x) => x.companyId === companyId && (x.status === "submitted" || x.status === "in_review"));
    const missing = missingUpTo(Math.max(2, request?.targetLevel ?? 2) as VerificationLevel, c, d);
    if (missing.length) throw new Error(`missing:${missing.join(",")}`);
    m.approvedAt = nowIso();
    m.approvedBy = v.user.id;
    m.startsAt = m.startsAt ?? nowIso();
    m.endsAt = m.endsAt ?? new Date(Date.now() + 365 * 864e5).toISOString();
    c.state = "active";
    c.verificationLevel = attainableLevel(c, d);
    c.verificationCheckedAt = nowIso();
    for (const r of d.verificationRequests.filter((x) => x.companyId === companyId && (x.status === "submitted" || x.status === "in_review"))) { r.status = "approved"; r.decidedAt = nowIso(); }
    for (const u of d.users.filter((x) => x.companyId === companyId)) d.notifications.unshift({ id: id("n"), userId: u.id, kind: "approval", title: "Your membership has been approved", link: "/onboarding", createdAt: nowIso() });
    audit(v.user.id, "member.approve", "company", companyId, { level: c.verificationLevel });
  });
}

export async function rejectApplicationAction(companyId: string, note: string): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    for (const r of d.verificationRequests.filter((x) => x.companyId === companyId && (x.status === "submitted" || x.status === "in_review"))) { r.status = "needs_info"; r.notes = note.slice(0, 500); r.decidedAt = nowIso(); }
    for (const u of d.users.filter((x) => x.companyId === companyId)) d.notifications.unshift({ id: id("n"), userId: u.id, kind: "document", title: "Verification needs more information", link: "/onboarding", createdAt: nowIso() });
    audit(v.user.id, "member.request_info", "company", companyId, { note });
  });
}

/** Suspend: the company disappears from listings and chat immediately. */
export async function setSuspendedAction(companyId: string, suspended: boolean): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer", "trade_desk");
    const c = db().companies.find((x) => x.id === companyId);
    if (!c) throw new Error("not_found");
    const approved = db().memberships.some((m) => m.companyId === companyId && m.approvedAt);
    c.state = suspended ? "suspended" : approved ? "active" : "pending"; // reactivating never skips approval
    audit(v.user.id, suspended ? "member.suspend" : "member.reactivate", "company", companyId);
  });
}

export async function setLevelAction(companyId: string, level: VerificationLevel): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const c = db().companies.find((x) => x.id === companyId);
    if (!c || ![1, 2, 3, 4].includes(level)) throw new Error("invalid");
    const missing = missingUpTo(level, c, db());
    if (missing.length) throw new Error(`missing:${missing.join(",")}`);
    c.verificationLevel = level;
    c.verificationCheckedAt = nowIso();
    audit(v.user.id, "member.set_level", "company", companyId, { level });
  });
}

export async function setPlanAction(companyId: string, planId: string): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    const d = db();
    if (!d.plans.some((p) => p.id === planId)) throw new Error("plan");
    const m = [...d.memberships].reverse().find((x) => x.companyId === companyId);
    if (m) m.planId = planId;
    else d.memberships.push({ id: id("m"), companyId, planId, paid: false, createdAt: nowIso() });
    audit(v.user.id, "member.set_plan", "company", companyId, { planId });
  });
}

export async function reviewDocumentAction(docId: string, status: "accepted" | "rejected"): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    const doc = d.documents.find((x) => x.id === docId);
    if (!doc) throw new Error("not_found");
    doc.status = status;
    audit(v.user.id, `document.${status}`, "document", docId);
    // A valid replacement document lifts a paused badge
    const c = d.companies.find((x) => x.id === doc.companyId);
    if (c?.badgePaused && status === "accepted") {
      for (const old of d.documents.filter((x) => x.companyId === c.id && x.kind === doc.kind && x.status === "expired")) old.status = "rejected";
      c.badgePaused = d.documents.some((x) => x.companyId === c.id && x.status === "expired");
    }
  });
}

export async function scheduleInspectionAction(companyId: string, date: string): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("date");
    db().inspections.push({ id: id("i"), companyId, scheduledFor: new Date(`${date}T09:00:00+01:00`).toISOString() });
    audit(v.user.id, "inspection.schedule", "company", companyId, { date });
  });
}

export async function recordInspectionAction(inspectionId: string, outcome: "passed" | "failed"): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    const i = d.inspections.find((x) => x.id === inspectionId);
    if (!i) throw new Error("not_found");
    i.outcome = outcome;
    const c = d.companies.find((x) => x.id === i.companyId);
    if (c && outcome === "passed") upgradeFromEvidence(c);
    audit(v.user.id, `inspection.${outcome}`, "inspection", inspectionId);
  });
}

/** Final assessment passed: issue the ATA certificate. Trainees can never certify themselves. */
export async function issueCertificateAction(enrolmentId: string): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    const e = d.enrolments.find((x) => x.id === enrolmentId);
    if (!e) throw new Error("not_found");
    if (e.certificateSerial) return;
    if (e.completedModules.length < d.modules.length) throw new Error("modules_incomplete");
    const year = new Date().getFullYear();
    const n = d.enrolments.filter((x) => x.certificateSerial).length + 1;
    e.certificateSerial = `ATA-${year}-${String(n).padStart(4, "0")}`;
    d.notifications.unshift({ id: id("n"), userId: e.userId, kind: "approval", title: "Your ATA certificate has been issued", link: "/dashboard/academy", createdAt: nowIso() });
    const c = d.companies.find((x) => x.id === d.users.find((u) => u.id === e.userId)?.companyId);
    if (c) upgradeFromEvidence(c);
    audit(v.user.id, "certificate.issue", "enrolment", enrolmentId, { serial: e.certificateSerial });
  });
}

/** Expiry also runs automatically (see store.ts); this button forces it and logs the check. */
export async function runExpiryCheckAction(): Promise<R> {
  return run(async () => {
    const v = await staff("verification_officer");
    const d = db();
    applyExpiry(d.companies, d.documents);
    audit(v.user.id, "documents.expiry_check", "system", "documents");
  });
}

export async function setReportStatusAction(reportId: string, status: "investigating" | "closed"): Promise<R> {
  return run(async () => {
    const v = await staff("trade_desk");
    const r = db().reports.find((x) => x.id === reportId);
    if (!r) throw new Error("not_found");
    r.status = status;
    audit(v.user.id, `report.${status}`, "report", reportId);
  });
}

const priceSchema = z.object({ planId: z.string(), priceXaf: z.number().nullable(), priceUsd: z.number().nullable(), priceEur: z.number().nullable() });
export async function updatePlanPricesAction(input: z.infer<typeof priceSchema>): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    const p = priceSchema.parse(input);
    const plan = db().plans.find((x) => x.id === p.planId);
    if (!plan) throw new Error("not_found");
    Object.assign(plan, { priceXaf: p.priceXaf, priceUsd: p.priceUsd, priceEur: p.priceEur });
    audit(v.user.id, "plan.price_update", "plan", plan.id, p);
  });
}

const maSchema = z.object({ country: z.string().length(2), agoa: z.enum(["eligible", "not_eligible", "under_review", "not_applicable"]), afcfta: z.enum(["trading", "ratified", "signed", "not_signed"]), euScheme: z.string().max(10).nullable(), notes: z.string().max(500) });
export async function updateMarketAccessAction(input: z.infer<typeof maSchema>): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    const p = maSchema.parse(input);
    const d = db();
    const row = d.marketAccess.find((x) => x.country === p.country);
    if (row) Object.assign(row, { ...p, euScheme: p.euScheme || null, updatedAt: nowIso() });
    else d.marketAccess.push({ ...p, countryName: p.country, euScheme: p.euScheme || null, updatedAt: nowIso() });
    audit(v.user.id, "market_access.update", "country", p.country, p);
  });
}

export async function addEventAction(input: { kind: "event" | "webinar" | "cohort"; titleEn: string; titleFr: string; startsAt: string; location: string }): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    if (input.titleEn.length < 3) throw new Error("title");
    const e = { id: id("e"), ...input, startsAt: new Date(input.startsAt).toISOString() };
    db().events.push(e);
    audit(v.user.id, "content.event_add", "event", e.id);
  });
}

export async function addArticleAction(input: { kind: "insight" | "guide" | "news"; titleEn: string; titleFr: string; summaryEn: string; summaryFr: string; bodyEn: string; bodyFr: string }): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    if (input.titleEn.length < 5) throw new Error("title");
    const slug = input.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
    const a = { id: id("a"), slug, ...input, publishedAt: nowIso() };
    db().articles.unshift(a);
    audit(v.user.id, "content.article_add", "article", a.id);
  });
}

export async function addCohortAction(input: { name: string; startsOn: string; endsOn: string; format: string; seats: number }): Promise<R> {
  return run(async () => {
    const v = await staff("admin");
    const c = { id: id("co"), ...input, seatsTaken: 0, priceXaf: null };
    db().cohorts.push(c);
    audit(v.user.id, "content.cohort_add", "cohort", c.id);
  });
}

export async function resetDemoAction(): Promise<R> {
  return run(async () => {
    await staff("admin");
    const { resetDb } = await import("@/lib/data/store");
    resetDb();
  });
}
