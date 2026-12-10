import { describe, expect, it } from "vitest";
import { applyExpiry, attainableLevel, missingFor, missingUpTo, type Evidence } from "./verification";
import type { Company, DocumentRec } from "./types";

const c = (o: Partial<Company> = {}): Company => ({ id: "c", legalName: "X", displayName: "X", country: "CM", city: "", description: "", roles: ["supplier"], state: "active", verificationLevel: 1, badgePaused: false, categories: [], certifications: [], isDemo: false, createdAt: "", ...o });
const doc = (kind: DocumentRec["kind"], o: Partial<DocumentRec> = {}): DocumentRec => ({ id: kind, companyId: "c", kind, fileName: "f", status: "accepted", createdAt: "", ...o });
const none: Evidence = { documents: [], inspections: [], enrolments: [], users: [] };
const l2 = [doc("business_registration"), doc("tax_id"), doc("proof_of_address")];

describe("verification levels", () => {
  it("Level 2 needs all three documents accepted, not just uploaded", () => {
    expect(missingFor(2, c(), none)).toEqual(["business_registration", "tax_id", "proof_of_address"]);
    expect(missingFor(2, c(), { ...none, documents: [...l2.slice(0, 2), doc("proof_of_address", { status: "pending" })] })).toEqual(["proof_of_address"]);
    expect(attainableLevel(c(), { ...none, documents: l2 })).toBe(2);
  });
  it("ignores another company's documents", () => {
    expect(attainableLevel(c(), { ...none, documents: l2.map((d) => ({ ...d, companyId: "other" })) })).toBe(1);
  });
  it("Level 3 needs a passed inspection", () => {
    const insp = { id: "i", companyId: "c", scheduledFor: "" };
    expect(missingFor(3, c({ verificationLevel: 2 }), { ...none, inspections: [{ ...insp, outcome: "failed" }] })).toEqual(["inspection"]);
    expect(attainableLevel(c({ verificationLevel: 2 }), { ...none, inspections: [{ ...insp, outcome: "passed" }] })).toBe(3);
  });
  it("Level 4 needs the certificate and a current compliance document", () => {
    expect(missingUpTo(4, c({ verificationLevel: 3 }), none)).toEqual(["ata_certificate", "compliance_document"]);
  });
  it("expiry pauses the badge and blocks upgrades", () => {
    const company = c({ verificationLevel: 2 });
    const documents = [doc("certificate", { expiresAt: "2020-01-01" })];
    expect(applyExpiry([company], documents)).toBe(true);
    expect(documents[0].status).toBe("expired");
    expect(company.badgePaused).toBe(true);
    expect(applyExpiry([company], documents)).toBe(false);
    expect(missingFor(3, company, { ...none, documents })).toContain("expired_document");
  });
});
