import type { Company, DocumentRec, Enrolment, Inspection, User, VerificationLevel } from "./types";

/**
 * Evidence-based verification. A level is earned, never just picked:
 *  L2 business registration + tax ID + proof of address, each reviewed and accepted
 *  L3 L2 + a passed site inspection
 *  L4 L3 + ATA Academy certificate + a current compliance document or certificate
 */
export type Requirement = "business_registration" | "tax_id" | "proof_of_address" | "inspection" | "ata_certificate" | "compliance_document" | "expired_document";

export interface Evidence {
  documents: DocumentRec[];
  inspections: Inspection[];
  enrolments: Enrolment[];
  users: User[];
}

const today = () => new Date().toISOString().slice(0, 10);
const isCurrent = (d: DocumentRec) => d.status === "accepted" && (!d.expiresAt || d.expiresAt >= today());

/** What is still missing to move to `level`, assuming the company already holds the level below. */
export function missingFor(level: VerificationLevel, company: Company, ev: Evidence): Requirement[] {
  const docs = ev.documents.filter((d) => d.companyId === company.id);
  const has = (...kinds: DocumentRec["kind"][]) => docs.some((d) => kinds.includes(d.kind) && isCurrent(d));
  const missing: Requirement[] = [];
  if (level === 2) {
    for (const k of ["business_registration", "tax_id", "proof_of_address"] as const) if (!has(k)) missing.push(k);
  }
  if (level === 3 && !ev.inspections.some((i) => i.companyId === company.id && i.outcome === "passed")) missing.push("inspection");
  if (level === 4) {
    const userIds = ev.users.filter((u) => u.companyId === company.id).map((u) => u.id);
    if (!ev.enrolments.some((e) => e.certificateSerial && userIds.includes(e.userId))) missing.push("ata_certificate");
    if (!has("compliance", "certificate")) missing.push("compliance_document");
  }
  if (level > 1 && docs.some((d) => d.status === "expired")) missing.push("expired_document");
  return missing;
}

/** Highest level the evidence supports, climbing one step at a time from the current level. */
export function attainableLevel(company: Company, ev: Evidence): VerificationLevel {
  let level = company.verificationLevel;
  while (level < 4 && missingFor((level + 1) as VerificationLevel, company, ev).length === 0) level = (level + 1) as VerificationLevel;
  return level;
}

/** Everything missing between the current level and `target` (empty = allowed). Lowering a level is always allowed. */
export function missingUpTo(target: VerificationLevel, company: Company, ev: Evidence): Requirement[] {
  const out = new Set<Requirement>();
  for (let l = company.verificationLevel + 1; l <= target; l++) for (const r of missingFor(l as VerificationLevel, company, ev)) out.add(r);
  return [...out];
}

/** Expire out-of-date documents and pause the affected badges. Returns true when something changed. */
export function applyExpiry(companies: Company[], documents: DocumentRec[]): boolean {
  let changed = false;
  for (const d of documents) {
    if (d.status === "accepted" && d.expiresAt && d.expiresAt < today()) {
      d.status = "expired";
      changed = true;
    }
  }
  for (const c of companies) {
    if (!c.badgePaused && documents.some((d) => d.companyId === c.id && d.status === "expired")) {
      c.badgePaused = true;
      changed = true;
    }
  }
  return changed;
}
