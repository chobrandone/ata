import { describe, expect, it } from "vitest";
import { maskContactDetails, shouldMask } from "./masking";
import { canTrade, isListedSupplier, tradeBlocker } from "./access";
import { matchMandates } from "./finance";
import type { Company, FinanceMandate, Membership } from "./types";

const company = (o: Partial<Company> = {}): Company => ({
  id: "c1", legalName: "X", displayName: "X", country: "CM", city: "Douala", description: "", roles: ["supplier"], state: "active",
  verificationLevel: 3, badgePaused: false, categories: ["cocoa"], certifications: [], isDemo: true, createdAt: new Date().toISOString(), ...o,
});
const membership = (o: Partial<Membership> = {}): Membership => ({ id: "m1", companyId: "c1", planId: "buyer_standard", paid: true, approvedAt: new Date().toISOString(), createdAt: new Date().toISOString(), ...o });

describe("contact masking", () => {
  it.each([
    ["Call me on +237 6 99 12 34 56", "phone"],
    ["my number is 0024 455 501 99", "phone"],
    ["write to sales@example.com", "email"],
    ["sales (at) example (dot) com", "email"],
    ["chat on https://wa.me/237699123456", "whatsapp"],
    ["IBAN CM21 1000 1000 1234 5678 9012 345", "bank_details"],
    ["SWIFT: ABCDCMCX", "bank_details"],
  ])("masks %s", (text, reason) => {
    const r = maskContactDetails(text);
    expect(r.flags).toContain(reason);
    expect(r.masked).toContain("[hidden until Deal Room]");
  });

  it("leaves quantities and prices alone", () => {
    const r = maskContactDetails("We can ship 20 000 000 kg or 1500000 XAF per lot, MOQ 25 MT");
    expect(r.flags).toEqual([]);
    expect(r.masked).toContain("20 000 000 kg");
  });

  it("detects off-platform payment requests", () => {
    expect(maskContactDetails("Please pay directly via Western Union").offPlatformPayment).toBe(true);
    expect(maskContactDetails("Merci de payer hors plateforme par mobile money").offPlatformPayment).toBe(true);
    expect(maskContactDetails("We accept the LC through the platform").offPlatformPayment).toBe(false);
  });

  it("does not mask in the Deal Room", () => {
    expect(shouldMask("deal_room")).toBe(false);
    expect(shouldMask("inquiry")).toBe(true);
  });
});

describe("subscription gate", () => {
  it("requires active + paid + approved", () => {
    expect(canTrade(company(), membership())).toBe(true);
    expect(canTrade(company(), membership({ approvedAt: undefined }))).toBe(false); // payment alone is not enough
    expect(canTrade(company(), membership({ paid: false }))).toBe(false);
    expect(canTrade(company({ state: "pending" }), membership())).toBe(false);
    expect(canTrade(company({ state: "suspended" }), membership())).toBe(false);
  });
  it("explains the blocker", () => {
    expect(tradeBlocker(company({ state: "pending" }), membership({ approvedAt: undefined }))).toBe("awaiting_approval");
    expect(tradeBlocker(company(), undefined)).toBe("no_plan");
  });
  it("lists only active Level 2+ suppliers whose badge is not paused", () => {
    expect(isListedSupplier(company())).toBe(true);
    expect(isListedSupplier(company({ verificationLevel: 1 }))).toBe(false);
    expect(isListedSupplier(company({ state: "suspended" }))).toBe(false);
    expect(isListedSupplier(company({ badgePaused: true }))).toBe(false);
  });
});

describe("finance routing", () => {
  const m = (o: Partial<FinanceMandate>): FinanceMandate => ({ id: "fm", financierCompanyId: "b", minAmountUsd: 10_000, maxAmountUsd: 500_000, sectors: [], countries: [], instruments: ["pre_export"], minVerificationLevel: 2, requiresAtaCertificate: false, riskNotes: "", active: true, ...o });
  it("routes only to mandates that match every criterion", () => {
    const mandates = [
      m({ id: "ok", financierCompanyId: "b1", sectors: ["cocoa"], countries: ["CM"] }),
      m({ id: "wrong-country", financierCompanyId: "b2", countries: ["KE"] }),
      m({ id: "too-small", financierCompanyId: "b3", maxAmountUsd: 50_000 }),
      m({ id: "needs-ata", financierCompanyId: "b4", requiresAtaCertificate: true }),
      m({ id: "wrong-instrument", financierCompanyId: "b5", instruments: ["letter_of_credit"] }),
      m({ id: "inactive", financierCompanyId: "b6", active: false }),
    ];
    const hits = matchMandates(mandates, { instrument: "pre_export", amountUsd: 120_000, sector: "cocoa", country: "CM" }, company());
    expect(hits.map((h) => h.id)).toEqual(["ok"]);
  });
});
