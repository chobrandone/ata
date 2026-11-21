import "server-only";
import type { Currency } from "@/lib/domain/types";

/**
 * One payment interface, three adapters. TEST MODE ONLY: no live keys are ever
 * accepted and no card data touches this server. With test keys configured an
 * adapter would create a hosted checkout session; without keys it simulates one.
 */
export interface CheckoutRequest { amount: number; currency: Currency; reference: string; description: string; customerEmail: string }
export interface CheckoutSession { provider: ProviderId; reference: string; checkoutUrl: string | null; simulated: boolean; methods: string[] }
export type ProviderId = "flutterwave" | "cinetpay" | "stripe";

export interface PaymentProvider {
  id: ProviderId;
  currencies: Currency[];
  methods: string[];
  createCheckout(req: CheckoutRequest): Promise<CheckoutSession>;
}

function assertTestKey(key: string | undefined, testPrefix: RegExp) {
  if (key && !testPrefix.test(key)) throw new Error("Live payment keys are not allowed. ATA Trade Hub runs payments in test mode only.");
}

const flutterwave: PaymentProvider = {
  id: "flutterwave",
  currencies: ["XAF", "USD", "EUR"],
  methods: ["MTN Mobile Money", "Orange Money", "Card"],
  async createCheckout(req) {
    const key = process.env.FLUTTERWAVE_SECRET_KEY;
    assertTestKey(key, /^FLWSECK_TEST/);
    if (!key) return { provider: "flutterwave", reference: req.reference, checkoutUrl: null, simulated: true, methods: this.methods };
    const res = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ tx_ref: req.reference, amount: req.amount, currency: req.currency, redirect_url: `${process.env.NEXT_PUBLIC_SITE_URL}/onboarding?paid=${req.reference}`, customer: { email: req.customerEmail }, payment_options: "mobilemoneyfranco,card" }),
    });
    const json = (await res.json()) as { data?: { link?: string } };
    return { provider: "flutterwave", reference: req.reference, checkoutUrl: json.data?.link ?? null, simulated: false, methods: this.methods };
  },
};

const cinetpay: PaymentProvider = {
  id: "cinetpay",
  currencies: ["XAF"],
  methods: ["MTN Mobile Money", "Orange Money", "Card"],
  async createCheckout(req) {
    // CinetPay sandbox credentials are site-id + api-key; without them we simulate.
    if (!process.env.CINETPAY_API_KEY || process.env.CINETPAY_MODE !== "test") return { provider: "cinetpay", reference: req.reference, checkoutUrl: null, simulated: true, methods: this.methods };
    return { provider: "cinetpay", reference: req.reference, checkoutUrl: null, simulated: true, methods: this.methods };
  },
};

const stripe: PaymentProvider = {
  id: "stripe",
  currencies: ["USD", "EUR"],
  methods: ["Card"],
  async createCheckout(req) {
    const key = process.env.STRIPE_SECRET_KEY;
    assertTestKey(key, /^sk_test_/);
    if (!key) return { provider: "stripe", reference: req.reference, checkoutUrl: null, simulated: true, methods: this.methods };
    const body = new URLSearchParams({
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/onboarding?paid=${req.reference}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/onboarding`,
      "line_items[0][price_data][currency]": req.currency.toLowerCase(),
      "line_items[0][price_data][product_data][name]": req.description,
      "line_items[0][price_data][unit_amount]": String(Math.round(req.amount * 100)),
      "line_items[0][quantity]": "1",
      client_reference_id: req.reference,
      customer_email: req.customerEmail,
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body });
    const json = (await res.json()) as { url?: string };
    return { provider: "stripe", reference: req.reference, checkoutUrl: json.url ?? null, simulated: false, methods: this.methods };
  },
};

export const PROVIDERS: Record<ProviderId, PaymentProvider> = { flutterwave, cinetpay, stripe };

export function providerFor(currency: Currency): PaymentProvider {
  if (currency === "XAF") return process.env.PAYMENTS_XAF_PROVIDER === "flutterwave" ? flutterwave : cinetpay;
  return stripe;
}
