import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { db } from "@/lib/data/store";
import { canTrade, tradeBlocker } from "@/lib/domain/access";
import type { Company, Membership, User } from "@/lib/domain/types";

export const SESSION_COOKIE = "ata_session";
const SECRET = process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me";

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
  return payload.split(".")[0] ?? null;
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
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
