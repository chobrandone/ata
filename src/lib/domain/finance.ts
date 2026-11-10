import type { Company, FinanceInstrument, FinanceMandate } from "./types";

export interface FinanceAsk {
  instrument: FinanceInstrument;
  amountUsd: number;
  sector: string; // category id
  country: string; // ISO-2
}

/** A request is routed only to banks whose mandate matches on every axis. */
export function mandateMatches(m: FinanceMandate, ask: FinanceAsk, requester: Company): boolean {
  if (!m.active) return false;
  if (ask.amountUsd < m.minAmountUsd || ask.amountUsd > m.maxAmountUsd) return false;
  if (m.instruments.length && !m.instruments.includes(ask.instrument)) return false;
  if (m.sectors.length && !m.sectors.includes(ask.sector)) return false;
  if (m.countries.length && !m.countries.includes(ask.country)) return false;
  if (requester.verificationLevel < m.minVerificationLevel) return false;
  if (m.requiresAtaCertificate && requester.verificationLevel < 4) return false;
  if (requester.badgePaused) return false;
  return true;
}

export function matchMandates(mandates: FinanceMandate[], ask: FinanceAsk, requester: Company): FinanceMandate[] {
  return mandates.filter((m) => mandateMatches(m, ask, requester));
}

export const INSTRUMENTS: FinanceInstrument[] = [
  "pre_export",
  "invoice_discounting",
  "letter_of_credit",
  "import_inventory",
  "guarantee_insurance",
];
