"use server";

import { z } from "zod";
import { getViewer } from "@/lib/auth/session";
import {
  ChatError, markRead, openSupportThread, reportThread, sendMessage, staffExport, staffSetFrozen, staffWarn, startInquiry, typing,
  type PublicMessage,
} from "@/lib/chat/service";
import { getTranslator } from "@/lib/chat/translate";
import { db } from "@/lib/data/store";
import { canSeeCompanyInThread } from "@/lib/data/queries";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof ChatError ? e.code : "error" });

export async function startInquiryAction(input: { supplierId: string; productId?: string; intent: "inquiry" | "quote" | "sample" }): Promise<Result<{ threadId: string }>> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    const t = startInquiry(v, input.supplierId, input);
    return { ok: true, threadId: t.id };
  } catch (e) {
    return fail(e);
  }
}

export async function openSupportAction(): Promise<Result<{ threadId: string }>> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    return { ok: true, threadId: openSupportThread(v).id };
  } catch (e) {
    return fail(e);
  }
}

const sendSchema = z.object({
  threadId: z.string().min(1),
  body: z.string().max(4000),
  kind: z.enum(["text", "quote", "sample_request", "purchase_order", "document"]).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  attachments: z.array(z.object({ name: z.string().max(200), size: z.number().max(5_000_000), type: z.string().max(100), dataUrl: z.string().max(7_000_000).optional() })).max(5).optional(),
  lang: z.enum(["en", "fr"]).optional(),
});

export async function sendMessageAction(input: z.infer<typeof sendSchema>): Promise<Result<{ message: PublicMessage }>> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  try {
    return { ok: true, message: sendMessage(v, parsed.data) };
  } catch (e) {
    return fail(e);
  }
}

export async function markReadAction(threadId: string) {
  const v = await getViewer();
  if (v) markRead(v, threadId);
}

export async function typingAction(threadId: string) {
  const v = await getViewer();
  if (v) typing(v, threadId);
}

export async function translateAction(messageId: string, target: "en" | "fr"): Promise<Result<{ text: string; provider: string }>> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  const m = db().messages.find((x) => x.id === messageId);
  const t = m && db().threads.find((x) => x.id === m.threadId);
  if (!m || !t || !(v.isStaff || (v.company && t.participantCompanyIds.includes(v.company.id))) || !canSeeCompanyInThread(v, t, m.senderCompanyId)) return { ok: false, error: "not_found" };
  try {
    const r = await getTranslator().translate(m.body, target);
    return { ok: true, ...r };
  } catch {
    return { ok: false, error: "translation" };
  }
}

export async function reportThreadAction(threadId: string, reason: string): Promise<Result> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    reportThread(v, threadId, reason);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function staffFreezeAction(threadId: string, frozen: boolean): Promise<Result> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    staffSetFrozen(v, threadId, frozen);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function staffWarnAction(threadId: string, text: string): Promise<Result> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    staffWarn(v, threadId, text.slice(0, 1000));
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function staffExportAction(threadId: string): Promise<Result<{ json: string }>> {
  const v = await getViewer();
  if (!v) return { ok: false, error: "auth" };
  try {
    return { ok: true, json: JSON.stringify(staffExport(v, threadId), null, 2) };
  } catch (e) {
    return fail(e);
  }
}
