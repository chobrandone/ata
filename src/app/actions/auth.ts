"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { clearSession, getViewer, setSession } from "@/lib/auth/session";
import { db, id, nowIso, persist } from "@/lib/data/store";
import { hashPassword } from "@/lib/data/seed";
import { dashboardHref } from "@/lib/data/queries";
import type { MemberRole } from "@/lib/domain/types";

export type AuthState = { ok: boolean; error?: string; field?: string } | null;

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : null;
};

export async function loginAction(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = db().users.find((u) => u.email === email);
  if (!user || user.passwordHash !== hashPassword(password)) return { ok: false, error: "invalid" };
  // The seeded accounts share a password published in the repository: switch them off together
  if (process.env.ATA_DEMO_LOGIN === "false" && user.email.endsWith("@demo.ata-hub.test")) return { ok: false, error: "invalid" };
  await setSession(user.id);
  const v = await getViewer();
  redirect(safeNext(form.get("next")) ?? (v ? dashboardHref(v) : "/"));
}

/** Demo-mode only: one-click sign-in as a seeded account. Disabled when Supabase is configured or ATA_DEMO_LOGIN=false. */
export async function demoLoginAction(userId: string) {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.ATA_DEMO_LOGIN === "false") return;
  const user = db().users.find((u) => u.id === userId);
  if (!user) return;
  await setSession(user.id);
  const v = await getViewer();
  redirect(v ? dashboardHref(v) : "/");
}

const ROLES: MemberRole[] = ["supplier", "local_buyer", "international_buyer", "trainee", "financier", "service_provider"];

const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(200),
  company: z.string().trim().min(2).max(160),
  country: z.string().length(2),
  roles: z.array(z.enum(ROLES as [MemberRole, ...MemberRole[]])).min(1),
  accept: z.literal("on"),
});

export async function signupAction(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse({
    fullName: form.get("fullName"),
    email: form.get("email"),
    password: form.get("password"),
    company: form.get("company"),
    country: form.get("country"),
    roles: form.getAll("roles"),
    accept: form.get("accept"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: "invalid", field: issue?.path[0]?.toString() };
  }
  const d = db();
  const v = parsed.data;
  if (d.users.some((u) => u.email === v.email)) return { ok: false, error: "exists", field: "email" };
  const companyId = id("c");
  d.companies.push({
    id: companyId, legalName: v.company, displayName: v.company, country: v.country.toUpperCase(), city: "", description: "",
    roles: v.roles, state: "registered", verificationLevel: 1, badgePaused: false, categories: [], certifications: [], isDemo: false, createdAt: nowIso(),
  });
  const userId = id("u");
  d.users.push({ id: userId, email: v.email, fullName: v.fullName, passwordHash: hashPassword(v.password), companyId, locale: "en", createdAt: nowIso() });
  const plan = String(form.get("plan") ?? "");
  if (d.plans.some((p) => p.id === plan && p.period !== "free")) {
    d.memberships.push({ id: id("m"), companyId, planId: plan, paid: false, createdAt: nowIso() });
  }
  persist();
  await setSession(userId);
  redirect("/onboarding");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}
