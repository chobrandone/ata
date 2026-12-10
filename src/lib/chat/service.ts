import "server-only";
import { bus, db, id, nowIso, persist } from "@/lib/data/store";
import { maskContactDetails, shouldMask } from "@/lib/domain/masking";
import { isListedSupplier } from "@/lib/domain/access";
import { canSeeCompanyInThread, canViewThread, threadsFor } from "@/lib/data/queries";
import type { Viewer } from "@/lib/auth/session";
import type { Attachment, Message, MessageKind, Thread, ThreadKind } from "@/lib/domain/types";

export type ChatEvent =
  | { type: "message"; threadId: string; message: PublicMessage }
  | { type: "typing"; threadId: string; companyId: string; name: string }
  | { type: "read"; threadId: string; companyId: string; at: string }
  | { type: "thread"; threadId: string; frozen: boolean };

/** What a client receives. originalBody is only included for staff. */
export type PublicMessage = Omit<Message, "originalBody"> & { originalBody?: string; senderName: string };

export class ChatError extends Error {
  constructor(public code: "forbidden" | "not_found" | "frozen" | "gate" | "invalid") {
    super(code);
  }
}

export function audit(actorUserId: string, action: string, targetType: string, targetId: string, meta?: Record<string, unknown>) {
  db().audit.unshift({ id: id("aud"), actorUserId, action, targetType, targetId, meta, createdAt: nowIso() });
  persist();
}

function notify(userIds: string[], title: string, link: string, kind = "message") {
  const d = db();
  for (const userId of userIds) d.notifications.unshift({ id: id("n"), userId, kind, title, link, createdAt: nowIso() });
}

const senderName = (m: Message) => {
  const d = db();
  if (m.isStaff) return "ATA trade desk";
  if (m.kind === "system") return "ATA Trade Hub";
  return d.companies.find((c) => c.id === m.senderCompanyId)?.displayName ?? "Member";
};

export function toPublic(m: Message, viewer: Viewer): PublicMessage {
  const { originalBody, ...rest } = m;
  return { ...rest, senderName: senderName(m), ...(viewer.isStaff && originalBody ? { originalBody } : {}) };
}

/** Threads a viewer may open (threads whose only counterparties are suspended are hidden). */
export const visibleThreads = threadsFor;

export function getThreadForViewer(viewer: Viewer, threadId: string) {
  const t = visibleThreads(viewer).find((x) => x.id === threadId);
  if (!t || !canViewThread(viewer, t)) throw new ChatError("not_found");
  if (viewer.isStaff) audit(viewer.user.id, "thread.view", "thread", t.id, { kind: t.kind });
  const messages = db().messages.filter((m) => m.threadId === t.id && canSeeCompanyInThread(viewer, t, m.senderCompanyId)).map((m) => toPublic(m, viewer));
  return { thread: t, messages };
}

/** Members may chat only when they can trade. Support threads are open to every member. */
function assertCanPost(viewer: Viewer, t: Thread) {
  if (viewer.isStaff) return;
  if (!viewer.company || !t.participantCompanyIds.includes(viewer.company.id)) throw new ChatError("forbidden");
  if (viewer.company.state === "suspended") throw new ChatError("forbidden");
  if (t.frozen) throw new ChatError("frozen");
  if (t.kind !== "support" && !viewer.canTrade) throw new ChatError("gate");
}

export function sendMessage(viewer: Viewer, input: { threadId: string; body: string; kind?: MessageKind; payload?: Record<string, unknown>; attachments?: Attachment[]; lang?: "en" | "fr" }): PublicMessage {
  const d = db();
  const t = d.threads.find((x) => x.id === input.threadId);
  if (!t) throw new ChatError("not_found");
  assertCanPost(viewer, t);
  if (viewer.isStaff && t.frozen) throw new ChatError("frozen");

  const raw = (input.body ?? "").slice(0, 4000);
  const kind: MessageKind = input.kind ?? "text";
  if (kind === "text" && !raw.trim() && !input.attachments?.length) throw new ChatError("invalid");

  let body = raw;
  let flags: string[] = [];
  let offPlatform = false;
  if (!viewer.isStaff && shouldMask(t.kind)) {
    const r = maskContactDetails(raw);
    body = r.masked;
    flags = r.flags;
    offPlatform = r.offPlatformPayment;
  } else if (!viewer.isStaff) {
    // Deal Room: details are visible, but off-platform payment requests still warn
    const r = maskContactDetails(raw);
    offPlatform = r.offPlatformPayment;
    if (offPlatform) flags = ["off_platform_payment"];
  }

  const msg: Message = {
    id: id("msg"),
    threadId: t.id,
    senderUserId: viewer.user.id,
    senderCompanyId: viewer.company?.id,
    kind,
    body,
    originalBody: body !== raw || flags.length ? raw : undefined,
    payload: input.payload,
    attachments: (input.attachments ?? []).slice(0, 5),
    flags,
    lang: input.lang ?? viewer.user.locale,
    isStaff: viewer.isStaff || undefined,
    createdAt: nowIso(),
  };
  d.messages.push(msg);
  t.lastMessageAt = msg.createdAt;
  if (viewer.company) t.readAt[viewer.company.id] = msg.createdAt;
  if (viewer.isStaff) audit(viewer.user.id, "thread.post", "thread", t.id);

  const emitted: Message[] = [msg];

  if (offPlatform) {
    const warn: Message = {
      id: id("msg"), threadId: t.id, senderUserId: "system", kind: "system",
      body: "off_platform_warning", attachments: [], flags: [], lang: "en", createdAt: nowIso(),
    };
    d.messages.push(warn);
    emitted.push(warn);
    d.reports.unshift({ id: id("rep"), reporterUserId: "system", threadId: t.id, subjectCompanyId: viewer.company?.id, reason: "Automatic alert: possible request to pay outside the platform.", status: "open", createdAt: nowIso() });
    notify(d.users.filter((u) => u.staffRole === "trade_desk" || u.staffRole === "admin").map((u) => u.id), "Off-platform payment alert in a thread", `/admin/oversight/${t.id}`, "alert");
  }

  // Notify counterparties without revealing content
  const buyerId = t.kind === "rfq" ? d.rfqs.find((r) => r.id === t.rfqId)?.buyerCompanyId : undefined;
  const toBuyerOnly = buyerId && viewer.company && viewer.company.id !== buyerId; // competitors are not told about each other
  const recipients = d.users.filter((u) => (!toBuyerOnly || u.companyId === buyerId) && u.companyId && t.participantCompanyIds.includes(u.companyId) && u.companyId !== viewer.company?.id).map((u) => u.id);
  notify(recipients, `New message in a ${t.kind.replace("_", " ")} thread`, `/messages/${t.id}`);
  persist();

  for (const m of emitted) bus().emit("chat", { type: "message", threadId: t.id, message: { ...m, originalBody: undefined, senderName: senderName(m) } } satisfies ChatEvent);
  return toPublic(msg, viewer);
}

export function markRead(viewer: Viewer, threadId: string) {
  const t = db().threads.find((x) => x.id === threadId);
  if (!t || !viewer.company || !t.participantCompanyIds.includes(viewer.company.id)) return;
  const at = nowIso();
  t.readAt[viewer.company.id] = at;
  persist();
  bus().emit("chat", { type: "read", threadId, companyId: viewer.company.id, at } satisfies ChatEvent);
}

export function typing(viewer: Viewer, threadId: string) {
  const t = db().threads.find((x) => x.id === threadId);
  if (!t || !viewer.company || !t.participantCompanyIds.includes(viewer.company.id)) return;
  bus().emit("chat", { type: "typing", threadId, companyId: viewer.company.id, name: viewer.company.displayName } satisfies ChatEvent);
}

/** Start (or reuse) an inquiry thread between a trading buyer and a listed supplier. */
export function startInquiry(viewer: Viewer, supplierId: string, opts: { productId?: string; intent: "inquiry" | "quote" | "sample" }): Thread {
  const d = db();
  if (!viewer.company || !viewer.canTrade) throw new ChatError("gate");
  const supplier = d.companies.find((c) => c.id === supplierId);
  if (!supplier || !isListedSupplier(supplier)) throw new ChatError("not_found");
  if (supplier.id === viewer.company.id) throw new ChatError("invalid");
  const product = opts.productId ? d.products.find((p) => p.id === opts.productId && p.companyId === supplier.id) : undefined;
  const subject = product ? product.name : "General inquiry";
  let t = d.threads.find((x) => x.kind === "inquiry" && x.participantCompanyIds.length === 2 && x.participantCompanyIds.includes(supplier.id) && x.participantCompanyIds.includes(viewer.company!.id) && x.subject === subject);
  if (!t) {
    t = { id: id("t"), kind: "inquiry", subject, participantCompanyIds: [viewer.company.id, supplier.id], frozen: false, createdAt: nowIso(), lastMessageAt: nowIso(), readAt: {} };
    d.threads.push(t);
    persist();
  }
  if (opts.intent === "sample" && product) {
    sendMessage(viewer, { threadId: t.id, body: "", kind: "sample_request", payload: { product: product.name, quantity: "To agree", courier: "To agree", status: "proposed" } });
  }
  return t;
}

export function openSupportThread(viewer: Viewer): Thread {
  const d = db();
  if (!viewer.company) throw new ChatError("forbidden");
  let t = d.threads.find((x) => x.kind === "support" && x.participantCompanyIds.length === 1 && x.participantCompanyIds[0] === viewer.company!.id);
  if (!t) {
    t = { id: id("t"), kind: "support", subject: "Trade desk support", participantCompanyIds: [viewer.company.id], frozen: false, createdAt: nowIso(), lastMessageAt: nowIso(), readAt: {} };
    d.threads.push(t);
    persist();
  }
  return t;
}

/** A member reports a conversation to the trade desk. */
export function reportThread(viewer: Viewer, threadId: string, reason: string) {
  const d = db();
  const t = visibleThreads(viewer).find((x) => x.id === threadId);
  if (!t || viewer.isStaff) throw new ChatError("not_found");
  const text = reason.trim().slice(0, 1000);
  if (text.length < 5) throw new ChatError("invalid");
  const others = t.participantCompanyIds.filter((c) => c !== viewer.company?.id);
  d.reports.unshift({ id: id("rep"), reporterUserId: viewer.user.id, threadId, subjectCompanyId: others.length === 1 ? others[0] : undefined, reason: text, status: "open", createdAt: nowIso() });
  notify(d.users.filter((u) => u.staffRole === "trade_desk" || u.staffRole === "admin").map((u) => u.id), "A member reported a conversation", "/admin/reports", "alert");
  persist();
}

/* ───────── Staff oversight ───────── */

function assertStaff(viewer: Viewer) {
  if (!viewer.isStaff) throw new ChatError("forbidden");
}

export function staffSetFrozen(viewer: Viewer, threadId: string, frozen: boolean) {
  assertStaff(viewer);
  const t = db().threads.find((x) => x.id === threadId);
  if (!t) throw new ChatError("not_found");
  t.frozen = frozen;
  audit(viewer.user.id, frozen ? "thread.freeze" : "thread.unfreeze", "thread", t.id);
  const sys: Message = { id: id("msg"), threadId, senderUserId: viewer.user.id, kind: "system", body: frozen ? "thread_frozen" : "thread_unfrozen", attachments: [], flags: [], lang: "en", isStaff: true, createdAt: nowIso() };
  db().messages.push(sys);
  persist();
  bus().emit("chat", { type: "thread", threadId, frozen } satisfies ChatEvent);
  bus().emit("chat", { type: "message", threadId, message: { ...sys, senderName: "ATA trade desk" } } satisfies ChatEvent);
}

export function staffWarn(viewer: Viewer, threadId: string, text: string) {
  assertStaff(viewer);
  audit(viewer.user.id, "thread.warn", "thread", threadId);
  const t = db().threads.find((x) => x.id === threadId);
  if (!t) throw new ChatError("not_found");
  const warn: Message = { id: id("msg"), threadId, senderUserId: viewer.user.id, kind: "system", body: text || "staff_warning", attachments: [], flags: [], lang: "en", isStaff: true, createdAt: nowIso() };
  db().messages.push(warn);
  t.lastMessageAt = warn.createdAt;
  persist();
  bus().emit("chat", { type: "message", threadId, message: { ...warn, senderName: "ATA trade desk" } } satisfies ChatEvent);
}

export function staffExport(viewer: Viewer, threadId: string) {
  assertStaff(viewer);
  const d = db();
  const t = d.threads.find((x) => x.id === threadId);
  if (!t) throw new ChatError("not_found");
  audit(viewer.user.id, "thread.export", "thread", t.id);
  return {
    thread: { ...t, participants: t.participantCompanyIds.map((cid) => d.companies.find((c) => c.id === cid)?.displayName) },
    messages: d.messages.filter((m) => m.threadId === t.id).map((m) => ({ at: m.createdAt, from: senderName(m), kind: m.kind, body: m.originalBody ?? m.body, flags: m.flags, payload: m.payload })),
    exportedAt: nowIso(),
    exportedBy: viewer.user.email,
  };
}

export const threadKinds: ThreadKind[] = ["inquiry", "rfq", "deal_room", "finance", "support"];
