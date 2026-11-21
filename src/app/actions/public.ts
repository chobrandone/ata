"use server";

import { z } from "zod";
import { db, id, nowIso, persist } from "@/lib/data/store";

export type FormState = { ok: boolean; error?: string } | null;

export async function subscribeNewsletter(_: FormState, form: FormData): Promise<FormState> {
  const email = z.string().email().safeParse(form.get("email"));
  if (!email.success) return { ok: false, error: "email" };
  const d = db();
  if (!d.newsletter.some((n) => n.email === email.data)) d.newsletter.push({ email: email.data, createdAt: nowIso() });
  persist();
  return { ok: true };
}

const enquiry = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  company: z.string().max(160).optional(),
  topic: z.string().max(60),
  message: z.string().min(10).max(4000),
});

export async function sendEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const parsed = enquiry.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.path[0]?.toString() ?? "invalid" };
  db().enquiries.push({ id: id("enq"), ...parsed.data, createdAt: nowIso() });
  persist();
  return { ok: true };
}
