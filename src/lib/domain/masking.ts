/**
 * Contact-detail masking for chat. Until a thread reaches the Deal Room stage,
 * phone numbers, emails, WhatsApp links and bank details are replaced with a
 * placeholder and the message is flagged for the trade desk.
 */

export type FlagReason = "phone" | "email" | "whatsapp" | "bank_details" | "off_platform_payment";

export interface MaskResult {
  masked: string;
  flags: FlagReason[];
  /** True when the text asks the other party to pay outside the platform. */
  offPlatformPayment: boolean;
}

const MASK = "[hidden until Deal Room]";

const patterns: { reason: FlagReason; re: RegExp }[] = [
  { reason: "whatsapp", re: /\b(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/[^\s]*/gi },
  { reason: "email", re: /[A-Z0-9._%+-]+\s*(?:@|\(at\)|\[at\])\s*[A-Z0-9.-]+\s*(?:\.|\(dot\)|\[dot\])\s*[A-Z]{2,}/gi },
  // IBAN (2 letters, 2 digits, 10–30 alphanumerics, spaces allowed) and SWIFT/BIC after a keyword
  { reason: "bank_details", re: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]){10,30}\b/g },
  { reason: "bank_details", re: /\b(?:swift|bic|iban|account\s*(?:no|number|#)|rib|compte)\s*[:#]?\s*[A-Z0-9][A-Z0-9 -]{5,}/gi },
  // Phone numbers: 8+ digits with optional +, spaces, dots, dashes or parentheses
  { reason: "phone", re: /(?:\+|00)?\d[\d\s().-]{6,}\d/g },
];

const offPlatformRe =
  /\b(pay|payer|paiement|payment|send|envoy\w*|transfer|virement|wire)\b[^.!?\n]{0,60}\b(outside|hors|direct(?:ly|ement)?|my account|mon compte|western union|moneygram|mobile money|momo|orange money|crypto|bitcoin|usdt|cash)\b/i;

export function maskContactDetails(text: string): MaskResult {
  const flags = new Set<FlagReason>();
  let masked = text;
  for (const { reason, re } of patterns) {
    masked = masked.replace(re, (match: string, ...rest: unknown[]) => {
      // Ignore numeric runs that are quantities or prices ("20 000 000 XAF"), not phone numbers
      if (reason === "phone") {
        const digits = match.replace(/\D/g, "");
        if (digits.length < 8) return match;
        const offset = rest[rest.length - 2] as number;
        const src = rest[rest.length - 1] as string;
        const after = src.slice(offset + match.length, offset + match.length + 7);
        const before = src.slice(Math.max(0, offset - 5), offset);
        if (/^\s*(kg|mt|t\b|tons?|tonnes?|usd|xaf|eur|fcfa|\$|€)/i.test(after) || /(usd|xaf|eur|\$|€)\s*$/i.test(before)) return match;
      }
      flags.add(reason);
      return MASK;
    });
  }
  const offPlatformPayment = offPlatformRe.test(text);
  if (offPlatformPayment) flags.add("off_platform_payment");
  return { masked, flags: [...flags], offPlatformPayment };
}

/** Masking applies everywhere except Deal Room threads. */
export function shouldMask(threadKind: string): boolean {
  return threadKind !== "deal_room";
}
