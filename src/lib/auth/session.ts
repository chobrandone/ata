import "server-only";
import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { db } from "@/lib/data/store";
import { canTrade, tradeBlocker } from "@/lib/domain/access";
import type { Company, Membership, User } from "@/lib/domain/types";

export const SESSION_COOKIE = "ata_session";
const MAX_AGE_S = 60 * 60 * 24 * 14;

/** In production without SESSION_SECRET, use a random key: sign-ins reset on restart, but cookies can't be forged. */
function resolveSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV !== "production") return "dev-only-insecure-secret-change-me";
  console.warn("SESSION_SECRET is not set: using a temporary key. Members will be signed out on every restart.");
  const g = globalThis as unknown as { __ataKey?: string };
  return (g.__ataKey ??= randomBytes(32).toString("hex")); // shared by every server bundle in this process
}
const SECRET = resolveSecret();

const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("base64url");

export function encodeSession(userId: string) {
  const payload = `${userId}.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(token: string | undefined): string | null {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const expected = sign(payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [userId, issued] = payload.split(".");
  if (!userId || !(Date.now() - Number(issued) < MAX_AGE_S * 1000)) return null;
  return userId;
}

export interface Viewer {
  user: User;
  company?: Company;
  membership?: Membership;
  canTrade: boolean;
  blocker: ReturnType<typeof tradeBlocker>;
  isStaff: boolean;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const jar = await cookies();
  const userId = decodeSession(jar.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const d = db();
  const user = d.users.find((u) => u.id === userId);
  if (!user) return null;
  const company = user.companyId ? d.companies.find((c) => c.id === user.companyId) : undefined;
  const membership = company
    ? [...d.memberships].reverse().find((m) => m.companyId === company.id)
    : undefined;
  return {
    user,
    company,
    membership,
    canTrade: canTrade(company, membership),
    blocker: user.staffRole ? null : tradeBlocker(company, membership),
    isStaff: Boolean(user.staffRole),
  };
});

export async function setSession(userId: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, encodeSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
