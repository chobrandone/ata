import type { Company, Membership } from "./types";

/**
 * Trading access requires all three: an active account, a paid membership and
 * staff approval. Payment alone never grants access.
 */
export function canTrade(company: Company | undefined, membership: Membership | undefined, now = new Date()): boolean {
  if (!company || !membership) return false;
  if (company.state !== "active") return false;
  if (!membership.paid) return false;
  if (!membership.approvedAt) return false;
  if (membership.endsAt && new Date(membership.endsAt) < now) return false;
  return true;
}

/** Why a company cannot trade yet — used to explain the gate in the UI. */
export function tradeBlocker(company: Company | undefined, membership: Membership | undefined):
  | "no_account" | "suspended" | "no_plan" | "unpaid" | "awaiting_approval" | "expired" | null {
  if (!company) return "no_account";
  if (company.state === "suspended") return "suspended";
  if (!membership) return "no_plan";
  if (!membership.paid) return "unpaid";
  if (!membership.approvedAt || company.state !== "active") return "awaiting_approval";
  if (membership.endsAt && new Date(membership.endsAt) < new Date()) return "expired";
  return null;
}

/** A supplier appears in the marketplace when active, Level 2+, and its badge isn't paused. */
export function isListedSupplier(company: Company): boolean {
  return (
    company.roles.includes("supplier") &&
    company.state === "active" &&
    company.verificationLevel >= 2 &&
    !company.badgePaused
  );
}

/** Level 4 requires Level 3 plus a current Academy certificate. */
export function isDealRoomEligible(company: Company): boolean {
  return company.verificationLevel >= 4 && !company.badgePaused;
}
