import { createHash } from "node:crypto";
import type * as T from "@/lib/domain/types";

/**
 * Demo seed. Every company is clearly labelled "Demo". Dates are relative to the
 * moment the store is created so the data never looks stale.
 *
 * Demo sign-in: every seeded account uses DEMO_PASSWORD below. Demo mode only —
 * Supabase Auth replaces this when NEXT_PUBLIC_SUPABASE_URL is configured.
 */
export const DEMO_PASSWORD = "ata-demo-2026";

export const hashPassword = (pw: string) => createHash("sha256").update(`ata::${pw}`).digest("hex");

const day = 86_400_000;
const rel = (days: number) => new Date(Date.now() + days * day).toISOString();
const relDate = (days: number) => rel(days).slice(0, 10);

export interface Db {
  users: T.User[];
  companies: T.Company[];
  plans: T.Plan[];
  memberships: T.Membership[];
  documents: T.DocumentRec[];
  verificationRequests: T.VerificationRequest[];
  inspections: T.Inspection[];
  categories: T.Category[];
  products: T.Product[];
  rfqs: T.Rfq[];
  quotes: T.Quote[];
  threads: T.Thread[];
  messages: T.Message[];
  dealRooms: T.DealRoom[];
  mandates: T.FinanceMandate[];
  financeRequests: T.FinanceRequest[];
  financeOffers: T.FinanceOffer[];
  serviceRequests: T.ServiceRequest[];
  cohorts: T.Cohort[];
  modules: T.AcademyModule[];
  enrolments: T.Enrolment[];
  marketAccess: T.MarketAccessRule[];
  articles: T.Article[];
  events: T.EventRec[];
  notifications: T.Notification[];
  reports: T.Report[];
  audit: T.AuditEntry[];
  payments: T.Payment[];
  savedSuppliers: { userId: string; companyId: string }[];
  newsletter: { email: string; createdAt: string }[];
  enquiries: { id: string; name: string; email: string; topic: string; message: string; createdAt: string }[];
}

const company = (c: Partial<T.Company> & Pick<T.Company, "id" | "displayName" | "country" | "city" | "roles">): T.Company => ({
  legalName: c.displayName,
  description: "",
  state: "active",
  verificationLevel: 1,
  badgePaused: false,
  categories: [],
  certifications: [],
  isDemo: true,
  createdAt: rel(-200),
  ...c,
});

export function createSeed(): Db {
  const pw = hashPassword(DEMO_PASSWORD);
  const user = (id: string, email: string, fullName: string, extra: Partial<T.User> = {}): T.User => ({
    id, email, fullName, passwordHash: pw, locale: "en", createdAt: rel(-180), ...extra,
  });

  const categories: T.Category[] = [
    { id: "cocoa", hsChapter: "18", image: "cocoa", sort: 1 },
    { id: "coffee", hsChapter: "09", image: "coffee", sort: 2 },
    { id: "grains", hsChapter: "10", image: "grains", sort: 3 },
    { id: "spices", hsChapter: "09", image: "spices", sort: 4 },
    { id: "fruits", hsChapter: "08", image: "fruits", sort: 5 },
    { id: "oils", hsChapter: "15", image: "oils", sort: 6 },
    { id: "timber", hsChapter: "44", image: "timber", sort: 7 },
    { id: "textiles", hsChapter: "52", image: "textiles", sort: 8 },
    { id: "other", hsChapter: "—", image: "other", sort: 9 },
  ];

  const companies: T.Company[] = [
    company({ id: "c-sup-1", displayName: "Demo Supplier · Sanaga Cocoa Cooperative", country: "CM", city: "Ebolowa", roles: ["supplier", "trainee"], verificationLevel: 4, verificationCheckedAt: rel(-12), monthlyCapacity: "450 MT / month", categories: ["cocoa"], certifications: ["Rainforest Alliance", "Organic (EU)"], description: "Demo cooperative profile: smallholder cocoa aggregated, fermented and sun-dried at a central station, with grading before export." }),
    company({ id: "c-sup-2", displayName: "Demo Supplier · Volta Highlands Coffee", country: "GH", city: "Ho", roles: ["supplier"], verificationLevel: 3, verificationCheckedAt: rel(-30), monthlyCapacity: "35 MT / month", categories: ["coffee", "spices"], certifications: ["Fairtrade"], description: "Demo washing station and dry mill for robusta and specialty lots." }),
    company({ id: "c-sup-3", displayName: "Demo Supplier · Wouri Agro Processing", country: "CM", city: "Douala", roles: ["supplier"], verificationLevel: 3, verificationCheckedAt: rel(-20), monthlyCapacity: "600 MT / month", categories: ["grains", "oils"], certifications: ["ISO 22000"], description: "Demo processor of maize, rice and refined palm oil with port-side storage." }),
    company({ id: "c-sup-4", displayName: "Demo Supplier · Rift Valley Spice House", country: "KE", city: "Nakuru", roles: ["supplier"], verificationLevel: 2, verificationCheckedAt: rel(-45), monthlyCapacity: "20 MT / month", categories: ["spices"], certifications: ["KEBS"], description: "Demo spice cleaner and packer: ginger, chilli and turmeric." }),
    company({ id: "c-sup-5", displayName: "Demo Supplier · Lagoon Cashew Exports", country: "CI", city: "Abidjan", roles: ["supplier"], verificationLevel: 4, verificationCheckedAt: rel(-8), monthlyCapacity: "300 MT / month", categories: ["other", "fruits"], certifications: ["BRCGS", "HACCP"], description: "Demo raw and processed cashew kernels, W240–W320 grades." }),
    company({ id: "c-sup-6", displayName: "Demo Supplier · Sahel Shea Women's Union", country: "SN", city: "Kaolack", roles: ["supplier", "trainee"], verificationLevel: 2, verificationCheckedAt: rel(-60), monthlyCapacity: "15 MT / month", categories: ["oils"], certifications: ["Organic (USDA)"], description: "Demo women's cooperative producing unrefined shea butter." }),
    company({ id: "c-sup-7", displayName: "Demo Supplier · Kilombero Rice Mills", country: "TZ", city: "Ifakara", roles: ["supplier"], verificationLevel: 3, verificationCheckedAt: rel(-15), monthlyCapacity: "800 MT / month", categories: ["grains"], certifications: ["TBS"], description: "Demo mill with parboiling and colour sorting." }),
    company({ id: "c-sup-8", displayName: "Demo Supplier · Kano Cotton & Wax", country: "NG", city: "Kano", roles: ["supplier"], verificationLevel: 2, verificationCheckedAt: rel(-90), monthlyCapacity: "40,000 m / month", categories: ["textiles"], certifications: ["OEKO-TEX"], badgePaused: true, description: "Demo ginnery and wax-print textile workshop. Badge paused: compliance document expired." }),
    company({ id: "c-sup-9", displayName: "Demo Supplier · Dja Timber Works", country: "CM", city: "Bertoua", roles: ["supplier"], verificationLevel: 3, verificationCheckedAt: rel(-25), monthlyCapacity: "1,200 m³ / month", categories: ["timber"], certifications: ["FSC", "FLEGT"], description: "Demo sawmill with legality-verified sawn hardwood." }),
    company({ id: "c-sup-10", displayName: "Demo Supplier · Suspended Example Ltd", country: "CM", city: "Yaoundé", roles: ["supplier"], verificationLevel: 2, state: "suspended", categories: ["cocoa"], description: "Demo record used to show that suspended members disappear." }),
    company({ id: "c-sup-11", displayName: "Demo Supplier · Mount Elgon Fruits", country: "UG", city: "Mbale", roles: ["supplier"], verificationLevel: 1, state: "pending", categories: ["fruits"], description: "Demo applicant awaiting review." }),

    company({ id: "c-buy-1", displayName: "Demo Buyer · Littoral Distribution SARL", country: "CM", city: "Douala", roles: ["local_buyer"], verificationLevel: 2, verificationCheckedAt: rel(-40), description: "Demo regional food distributor." }),
    company({ id: "c-buy-2", displayName: "Demo Buyer · Hudson Fine Foods Import", country: "US", city: "Newark, NJ", roles: ["international_buyer"], verificationLevel: 2, verificationCheckedAt: rel(-22), description: "Demo US specialty food importer." }),
    company({ id: "c-buy-3", displayName: "Demo Buyer · Paid, Not Yet Approved", country: "FR", city: "Marseille", roles: ["international_buyer"], verificationLevel: 1, state: "pending", description: "Demo buyer who has paid but is awaiting staff approval." }),

    company({ id: "c-bank-1", displayName: "Demo Bank · Central African Trade Bank", country: "CM", city: "Douala", roles: ["financier"], verificationLevel: 2, verificationCheckedAt: rel(-50), description: "Demo commercial bank, agri pre-export desk." }),
    company({ id: "c-bank-2", displayName: "Demo Fund · Atlantic Export Finance", country: "US", city: "Washington, DC", roles: ["financier"], verificationLevel: 2, verificationCheckedAt: rel(-50), description: "Demo trade finance fund focused on LCs and receivables." }),
    company({ id: "c-bank-3", displayName: "Demo Bank · East Africa Commodity Credit", country: "KE", city: "Nairobi", roles: ["financier"], verificationLevel: 2, verificationCheckedAt: rel(-50), description: "Demo lender for East African grain and coffee." }),

    company({ id: "c-svc-1", displayName: "Demo Provider · Gulf of Guinea Freight", country: "CM", city: "Douala", roles: ["service_provider"], verificationLevel: 3, verificationCheckedAt: rel(-35), description: "Demo freight forwarder: ocean, road and rail across CEMAC." }),
    company({ id: "c-svc-2", displayName: "Demo Provider · Precision Inspection Services", country: "GH", city: "Tema", roles: ["service_provider"], verificationLevel: 3, verificationCheckedAt: rel(-35), description: "Demo pre-shipment inspection and sampling." }),
  ];

  const users: T.User[] = [
    user("u-admin", "admin@demo.ata-hub.test", "Demo Admin", { staffRole: "admin" }),
    user("u-officer", "officer@demo.ata-hub.test", "Demo Verification Officer", { staffRole: "verification_officer" }),
    user("u-desk", "desk@demo.ata-hub.test", "Demo Trade Desk", { staffRole: "trade_desk", locale: "fr" }),
    user("u-sup-1", "supplier@demo.ata-hub.test", "Demo Supplier Manager", { companyId: "c-sup-1", locale: "fr" }),
    user("u-sup-2", "coffee@demo.ata-hub.test", "Demo Coffee Manager", { companyId: "c-sup-2" }),
    user("u-sup-3", "agro@demo.ata-hub.test", "Demo Agro Manager", { companyId: "c-sup-3", locale: "fr" }),
    user("u-sup-10", "suspended@demo.ata-hub.test", "Demo Suspended Supplier", { companyId: "c-sup-10" }),
    user("u-sup-11", "applicant@demo.ata-hub.test", "Demo Applicant", { companyId: "c-sup-11" }),
    user("u-buy-1", "local.buyer@demo.ata-hub.test", "Demo Local Buyer", { companyId: "c-buy-1", locale: "fr" }),
    user("u-buy-2", "buyer@demo.ata-hub.test", "Demo International Buyer", { companyId: "c-buy-2" }),
    user("u-buy-3", "unapproved@demo.ata-hub.test", "Demo Unapproved Buyer", { companyId: "c-buy-3" }),
    user("u-bank-1", "bank@demo.ata-hub.test", "Demo Bank Officer", { companyId: "c-bank-1", locale: "fr" }),
    user("u-bank-2", "fund@demo.ata-hub.test", "Demo Fund Analyst", { companyId: "c-bank-2" }),
    user("u-bank-3", "eabank@demo.ata-hub.test", "Demo East Africa Banker", { companyId: "c-bank-3" }),
    user("u-svc-1", "freight@demo.ata-hub.test", "Demo Freight Manager", { companyId: "c-svc-1", locale: "fr" }),
    user("u-svc-2", "inspection@demo.ata-hub.test", "Demo Inspection Lead", { companyId: "c-svc-2" }),
  ];

  const plans: T.Plan[] = [
    { id: "visitor", audience: "visitor", priceXaf: 0, priceUsd: 0, priceEur: 0, period: "free", sort: 1 },
    { id: "registered", audience: "pending", priceXaf: 0, priceUsd: 0, priceEur: 0, period: "free", sort: 2 },
    { id: "supplier_basic", audience: "supplier", priceXaf: null, priceUsd: null, priceEur: null, period: "year", sort: 3 },
    { id: "supplier_premium", audience: "supplier", priceXaf: null, priceUsd: null, priceEur: null, period: "year", featured: true, sort: 4 },
    { id: "buyer_standard", audience: "local_buyer", priceXaf: null, priceUsd: null, priceEur: null, period: "year", sort: 5 },
    { id: "buyer_international", audience: "international_buyer", priceXaf: null, priceUsd: null, priceEur: null, period: "year", featured: true, sort: 6 },
    { id: "financier", audience: "financier", priceXaf: null, priceUsd: null, priceEur: null, period: "year", sort: 7 },
    { id: "service_provider", audience: "service_provider", priceXaf: null, priceUsd: null, priceEur: null, period: "year", sort: 8 },
  ];

  const planFor = (c: T.Company) =>
    c.roles.includes("supplier") ? (c.verificationLevel >= 4 ? "supplier_premium" : "supplier_basic")
    : c.roles.includes("international_buyer") ? "buyer_international"
    : c.roles.includes("local_buyer") ? "buyer_standard"
    : c.roles.includes("financier") ? "financier" : "service_provider";

  const memberships: T.Membership[] = companies
    .filter((c) => c.id !== "c-sup-11")
    .map((c, i) => ({
      id: `m-${i + 1}`,
      companyId: c.id,
      planId: planFor(c),
      paid: true,
      approvedAt: c.state === "active" || c.state === "suspended" ? rel(-150) : undefined,
      approvedBy: c.state === "active" ? "u-officer" : undefined,
      startsAt: rel(-150),
      endsAt: rel(215),
      createdAt: rel(-160),
    }));

  const P = (id: string, companyId: string, categoryId: string, name: string, hsCode: string, volume: string, moq: string, certs: string[], desc: string): T.Product => {
    const c = companies.find((x) => x.id === companyId)!;
    return { id, companyId, categoryId, name, description: desc, originCountry: c.country, hsCode, availableVolume: volume, moq, certifications: certs, image: categoryId, published: true, createdAt: rel(-100) };
  };

  const products: T.Product[] = [
    P("p-1", "c-sup-1", "cocoa", "Fermented cocoa beans, Grade I", "1801.00", "450 MT / month", "25 MT", ["Rainforest Alliance"], "Main-crop beans, 5–7 day box fermentation, moisture below 7.5%, bean count 95–100 per 100 g."),
    P("p-2", "c-sup-1", "cocoa", "Natural cocoa butter", "1804.00", "60 MT / month", "5 MT", ["Organic (EU)"], "Deodorised natural butter in 25 kg cartons."),
    P("p-3", "c-sup-2", "coffee", "Washed robusta, screen 16+", "0901.11", "35 MT / month", "1 container (19.2 MT)", ["Fairtrade"], "Fully washed, cupped on arrival, traceable to station."),
    P("p-4", "c-sup-2", "spices", "Dried split ginger", "0910.11", "8 MT / month", "2 MT", [], "Sun-dried and sorted, low fibre."),
    P("p-5", "c-sup-3", "grains", "Yellow maize, feed grade", "1005.90", "600 MT / month", "100 MT", ["ISO 22000"], "Aflatoxin tested per lot, bulk or 50 kg bags."),
    P("p-6", "c-sup-3", "oils", "Refined palm olein", "1511.90", "250 MT / month", "20 MT", ["ISO 22000"], "RBD olein, flexitank or drums."),
    P("p-7", "c-sup-4", "spices", "Bird's eye chilli, whole dried", "0904.21", "6 MT / month", "500 kg", ["KEBS"], "Machine-cleaned, steam-sterilisation available."),
    P("p-8", "c-sup-5", "other", "Cashew kernels W320", "0801.32", "300 MT / month", "1 container (15.8 MT)", ["BRCGS", "HACCP"], "Vacuum-packed in 22.68 kg tins or bags."),
    P("p-9", "c-sup-5", "fruits", "Dried mango slices", "0813.40", "12 MT / month", "1 MT", ["HACCP"], "No added sugar, 12–14% moisture."),
    P("p-10", "c-sup-6", "oils", "Unrefined shea butter", "1515.90", "15 MT / month", "1 MT", ["Organic (USDA)"], "Hand-processed by women's groups, grade A."),
    P("p-11", "c-sup-7", "grains", "Parboiled long-grain rice", "1006.30", "800 MT / month", "50 MT", ["TBS"], "Colour-sorted, 5% broken."),
    P("p-12", "c-sup-8", "textiles", "Cotton wax-print fabric", "5208.52", "40,000 m / month", "3,000 m", ["OEKO-TEX"], "6-yard pieces, colourfast."),
    P("p-13", "c-sup-9", "timber", "Sawn sapele, KD", "4407.29", "1,200 m³ / month", "40 m³", ["FSC", "FLEGT"], "Kiln-dried, FAS grade."),
    P("p-14", "c-sup-10", "cocoa", "Cocoa beans (suspended listing)", "1801.00", "—", "—", [], "Should never be visible."),
  ];

  const documents: T.DocumentRec[] = [
    { id: "d-1", companyId: "c-sup-1", kind: "business_registration", fileName: "rccm-demo.pdf", status: "accepted", createdAt: rel(-170) },
    { id: "d-2", companyId: "c-sup-1", kind: "tax_id", fileName: "niu-demo.pdf", status: "accepted", createdAt: rel(-170) },
    { id: "d-3", companyId: "c-sup-1", kind: "certificate", fileName: "phytosanitary-demo.pdf", expiresAt: relDate(24), status: "accepted", createdAt: rel(-90) },
    { id: "d-4", companyId: "c-sup-8", kind: "compliance", fileName: "oeko-tex-demo.pdf", expiresAt: relDate(-6), status: "expired", createdAt: rel(-380) },
    { id: "d-5", companyId: "c-sup-11", kind: "business_registration", fileName: "registration-demo.pdf", status: "pending", createdAt: rel(-3) },
    { id: "d-6", companyId: "c-sup-11", kind: "tax_id", fileName: "tin-demo.pdf", status: "pending", createdAt: rel(-3) },
    { id: "d-7", companyId: "c-buy-3", kind: "business_registration", fileName: "kbis-demo.pdf", status: "pending", createdAt: rel(-2) },
    { id: "d-9", companyId: "c-sup-11", kind: "proof_of_address", fileName: "address-demo.pdf", status: "pending", createdAt: rel(-3) },
    { id: "d-10", companyId: "c-buy-3", kind: "tax_id", fileName: "tva-demo.pdf", status: "pending", createdAt: rel(-2) },
    { id: "d-11", companyId: "c-buy-3", kind: "proof_of_address", fileName: "adresse-demo.pdf", status: "pending", createdAt: rel(-2) },
    { id: "d-8", companyId: "c-buy-2", kind: "business_registration", fileName: "llc-demo.pdf", status: "accepted", createdAt: rel(-60) },
  ];

  const verificationRequests: T.VerificationRequest[] = [
    { id: "vr-1", companyId: "c-sup-11", targetLevel: 2, status: "submitted", createdAt: rel(-3) },
    { id: "vr-2", companyId: "c-buy-3", targetLevel: 2, status: "in_review", createdAt: rel(-2) },
    { id: "vr-3", companyId: "c-sup-4", targetLevel: 3, status: "in_review", notes: "Site inspection to schedule", createdAt: rel(-6) },
  ];

  const inspections: T.Inspection[] = [
    { id: "i-1", companyId: "c-sup-4", scheduledFor: rel(9) },
    { id: "i-2", companyId: "c-sup-1", scheduledFor: rel(-120), outcome: "passed" },
  ];

  const rfqs: T.Rfq[] = [
    { id: "rfq-1", buyerCompanyId: "c-buy-2", categoryId: "cocoa", title: "Fermented cocoa beans for bean-to-bar line", details: "Main-crop, traceable lots. Samples required before contract.", quantity: "100 MT", incoterm: "FOB Douala", destination: "Newark, US", closesAt: relDate(14), status: "open", threadId: "t-2", createdAt: rel(-4) },
    { id: "rfq-2", buyerCompanyId: "c-buy-1", categoryId: "grains", title: "Parboiled rice, quarterly supply", details: "50 kg bags, private label possible.", quantity: "200 MT / quarter", incoterm: "DAP Douala", destination: "Douala, CM", closesAt: relDate(21), status: "open", createdAt: rel(-2) },
  ];

  const quotes: T.Quote[] = [
    { id: "q-1", rfqId: "rfq-1", supplierCompanyId: "c-sup-1", unitPrice: 0, currency: "USD", unit: "MT", incoterm: "FOB Douala", leadTimeDays: 30, notes: "Price to be confirmed after sample approval (demo).", createdAt: rel(-3) },
    { id: "q-2", rfqId: "rfq-1", supplierCompanyId: "c-sup-5", unitPrice: 0, currency: "USD", unit: "MT", incoterm: "FOB Abidjan", leadTimeDays: 45, notes: "Demo quote — partner cooperative lot.", createdAt: rel(-2) },
  ];

  const threads: T.Thread[] = [
    { id: "t-1", kind: "inquiry", subject: "Washed robusta — lot availability", participantCompanyIds: ["c-buy-2", "c-sup-2"], frozen: false, createdAt: rel(-6), lastMessageAt: rel(-1), readAt: { "c-buy-2": rel(-1) } },
    { id: "t-2", kind: "rfq", subject: "RFQ: Fermented cocoa beans, 100 MT", participantCompanyIds: ["c-buy-2", "c-sup-1", "c-sup-5"], rfqId: "rfq-1", frozen: false, createdAt: rel(-4), lastMessageAt: rel(-2), readAt: {} },
    { id: "t-3", kind: "deal_room", subject: "Deal Room: Cashew kernels W320", participantCompanyIds: ["c-buy-2", "c-sup-5"], frozen: false, createdAt: rel(-20), lastMessageAt: rel(-1), readAt: {} },
    { id: "t-4", kind: "support", subject: "Help with phytosanitary renewal", participantCompanyIds: ["c-sup-1"], frozen: false, createdAt: rel(-5), lastMessageAt: rel(-5), readAt: {} },
  ];

  const msg = (id: string, threadId: string, senderUserId: string, senderCompanyId: string | undefined, body: string, hoursAgo: number, extra: Partial<T.Message> = {}): T.Message => ({
    id, threadId, senderUserId, senderCompanyId, kind: "text", body, attachments: [], flags: [], lang: "en", createdAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), ...extra,
  });

  const messages: T.Message[] = [
    msg("msg-1", "t-1", "u-buy-2", "c-buy-2", "Hello — do you have screen 16+ washed robusta available for shipment next quarter?", 140),
    msg("msg-2", "t-1", "u-sup-2", "c-sup-2", "Yes, we can offer two containers. Would you like a pre-shipment sample?", 130),
    msg("msg-3", "t-1", "u-sup-2", "c-sup-2", "You can reach me directly on [hidden until Deal Room].", 128, { originalBody: "You can reach me directly on +233 24 555 0199.", flags: ["phone"] }),
    msg("msg-4", "t-1", "u-buy-2", "c-buy-2", "Let's keep it here on the platform. Please send a sample request card.", 30),
    msg("msg-5", "t-1", "u-sup-2", "c-sup-2", "", 24, { kind: "sample_request", payload: { product: "Washed robusta, screen 16+", quantity: "2 kg", courier: "Express courier", status: "proposed" } }),
    msg("msg-6", "t-2", "u-buy-2", "c-buy-2", "We are sourcing 100 MT of fermented beans for a bean-to-bar line. Quotes welcome.", 96, { kind: "text" }),
    msg("msg-7", "t-2", "u-sup-1", "c-sup-1", "", 72, { kind: "quote", lang: "fr", payload: { quoteId: "q-1", product: "Fermented cocoa beans, Grade I", quantity: "100 MT", incoterm: "FOB Douala", price: null, leadTimeDays: 30 } }),
    msg("msg-8", "t-2", "u-sup-5", "c-sup-5", "", 48, { kind: "quote", payload: { quoteId: "q-2", product: "Cocoa beans (partner lot)", quantity: "100 MT", incoterm: "FOB Abidjan", price: null, leadTimeDays: 45 } }),
    msg("msg-9", "t-3", "u-buy-2", "c-buy-2", "", 300, { kind: "purchase_order", payload: { poNumber: "DEMO-PO-0042", product: "Cashew kernels W320", quantity: "1 container (15.8 MT)", incoterm: "FOB Abidjan", status: "issued" } }),
    msg("msg-10", "t-3", "u-sup-5", "c-sup-5", "Contract signed. Our bank contact for the LC is trade.desk@lagoon-demo.test — we are in the Deal Room now so details are visible.", 200),
    msg("msg-11", "t-3", "u-sup-5", "c-sup-5", "", 26, { kind: "document", payload: { title: "Certificate of origin (demo)", docType: "certificate_of_origin" }, attachments: [{ name: "certificate-of-origin-demo.pdf", size: 182_000, type: "application/pdf" }] }),
    msg("msg-12", "t-4", "u-sup-1", "c-sup-1", "Bonjour, notre certificat phytosanitaire expire bientôt. Quelle est la procédure de renouvellement ?", 120, { lang: "fr" }),
    msg("msg-13", "t-4", "u-desk", undefined, "Bonjour ! Téléversez le nouveau certificat dans Documents ; nous le vérifions sous 48 h.", 110, { lang: "fr", isStaff: true }),
  ];

  const dealRooms: T.DealRoom[] = [
    {
      id: "dr-1", threadId: "t-3", buyerCompanyId: "c-buy-2", supplierCompanyId: "c-sup-5", contractValueUsd: 140_000, productSummary: "Cashew kernels W320 — 1 container", stage: "inspection", createdAt: rel(-20),
      milestones: [
        { id: "ms-1", label: "contract", dueOn: relDate(-15), doneAt: rel(-15) },
        { id: "ms-2", label: "samples", dueOn: relDate(-8), doneAt: rel(-9) },
        { id: "ms-3", label: "inspection", dueOn: relDate(4) },
        { id: "ms-4", label: "shipment", dueOn: relDate(18) },
        { id: "ms-5", label: "delivery", dueOn: relDate(48) },
      ],
    },
  ];

  const mandates: T.FinanceMandate[] = [
    { id: "fm-1", financierCompanyId: "c-bank-1", minAmountUsd: 20_000, maxAmountUsd: 500_000, sectors: ["cocoa", "coffee", "grains", "oils"], countries: ["CM", "CI", "GH"], instruments: ["pre_export", "invoice_discounting"], minVerificationLevel: 3, requiresAtaCertificate: false, riskNotes: "Demo: collateral managed warehouse for > USD 250k.", active: true },
    { id: "fm-2", financierCompanyId: "c-bank-2", minAmountUsd: 100_000, maxAmountUsd: 2_000_000, sectors: [], countries: [], instruments: ["letter_of_credit", "guarantee_insurance", "invoice_discounting"], minVerificationLevel: 4, requiresAtaCertificate: true, riskNotes: "Demo: ATA-certified exporters only.", active: true },
    { id: "fm-3", financierCompanyId: "c-bank-3", minAmountUsd: 10_000, maxAmountUsd: 300_000, sectors: ["grains", "coffee"], countries: ["KE", "TZ", "UG"], instruments: ["pre_export", "import_inventory"], minVerificationLevel: 2, requiresAtaCertificate: false, riskNotes: "Demo: East Africa only.", active: true },
  ];

  const cohorts: T.Cohort[] = [
    { id: "co-next", name: "Demo Cohort — Export Readiness", startsOn: relDate(38), endsOn: relDate(38 + 70), format: "Douala & online", seats: 30, seatsTaken: 18, priceXaf: null },
    { id: "co-now", name: "Demo Cohort — Current", startsOn: relDate(-28), endsOn: relDate(42), format: "Hybrid", seats: 30, seatsTaken: 30, priceXaf: null },
  ];

  const moduleKeys = ["readiness", "documentation", "labelling", "fda", "phytosanitary", "origin", "pricing", "buyers"];
  const modules: T.AcademyModule[] = moduleKeys.map((key, i) => ({ id: `mod-${i + 1}`, key, sort: i + 1, liveSessionAt: rel(-28 + i * 9 + 0.6) }));

  const enrolments: T.Enrolment[] = [
    { id: "en-1", cohortId: "co-now", userId: "u-sup-1", completedModules: ["mod-1", "mod-2", "mod-3", "mod-4", "mod-5", "mod-6", "mod-7", "mod-8"], certificateSerial: "ATA-DEMO-2026-0007", createdAt: rel(-40) },
    { id: "en-2", cohortId: "co-now", userId: "u-sup-3", completedModules: ["mod-1", "mod-2", "mod-3"], createdAt: rel(-35) },
  ];

  const now = rel(-1);
  const marketAccess: T.MarketAccessRule[] = [
    { country: "CM", countryName: "Cameroon", agoa: "not_eligible", afcfta: "ratified", euScheme: "EPA", notes: "Cameroon has not been AGOA-eligible since 1 January 2020. Admins must update this if the status changes.", updatedAt: now },
    { country: "GH", countryName: "Ghana", agoa: "eligible", afcfta: "trading", euScheme: "EPA", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "CI", countryName: "Côte d'Ivoire", agoa: "eligible", afcfta: "trading", euScheme: "EPA", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "KE", countryName: "Kenya", agoa: "eligible", afcfta: "trading", euScheme: "EPA", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "NG", countryName: "Nigeria", agoa: "eligible", afcfta: "ratified", euScheme: "GSP", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "SN", countryName: "Senegal", agoa: "eligible", afcfta: "ratified", euScheme: "EBA", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "TZ", countryName: "Tanzania", agoa: "eligible", afcfta: "trading", euScheme: "EBA", notes: "Check the current AGOA authorisation before shipping.", updatedAt: now },
    { country: "ET", countryName: "Ethiopia", agoa: "not_eligible", afcfta: "ratified", euScheme: "EBA", notes: "Removed from AGOA eligibility in January 2022.", updatedAt: now },
    { country: "UG", countryName: "Uganda", agoa: "not_eligible", afcfta: "ratified", euScheme: "EBA", notes: "Removed from AGOA eligibility in January 2024.", updatedAt: now },
  ];

  const articles: T.Article[] = [
    { id: "a-1", slug: "agoa-documentation-checklist", kind: "guide", titleEn: "AGOA documentation: what to assemble before your first US shipment", titleFr: "AGOA : les documents à réunir avant votre premier envoi aux États-Unis", summaryEn: "Eligibility is decided country by country and reviewed every year. Start with origin, product eligibility and FDA facility registration.", summaryFr: "L'éligibilité se décide pays par pays et est revue chaque année. Commencez par l'origine, l'éligibilité du produit et l'enregistrement FDA.", bodyEn: "", bodyFr: "", publishedAt: rel(-6) },
    { id: "a-2", slug: "afcfta-rules-of-origin", kind: "insight", titleEn: "AfCFTA rules of origin for first-time exporters", titleFr: "Règles d'origine de la ZLECAf pour les primo-exportateurs", summaryEn: "How value-added thresholds, tariff lines and certificates of origin work inside the continental free trade area.", summaryFr: "Seuils de valeur ajoutée, lignes tarifaires et certificats d'origine dans la zone de libre-échange continentale.", bodyEn: "", bodyFr: "", publishedAt: rel(-14) },
    { id: "a-3", slug: "incoterms-for-commodity-sellers", kind: "news", titleEn: "FOB, CIF or DAP? Choosing Incoterms that protect your margin", titleFr: "FOB, CIF ou DAP ? Choisir les Incoterms qui protègent votre marge", summaryEn: "A practical comparison of who pays, who insures and when risk transfers.", summaryFr: "Comparaison pratique : qui paie, qui assure et quand le risque est transféré.", bodyEn: "", bodyFr: "", publishedAt: rel(-21) },
  ];

  const events: T.EventRec[] = [
    { id: "e-1", kind: "webinar", titleEn: "Demo webinar: Selling to US specialty food buyers", titleFr: "Webinaire démo : vendre aux acheteurs américains", startsAt: rel(12), location: "Online" },
    { id: "e-2", kind: "event", titleEn: "Demo event: Douala export clinic", titleFr: "Événement démo : clinique export de Douala", startsAt: rel(26), location: "Douala, Cameroon" },
    { id: "e-3", kind: "cohort", titleEn: "Next ATA Academy cohort opens", titleFr: "Ouverture de la prochaine cohorte ATA Academy", startsAt: rel(38), location: "Douala & online" },
  ];

  const payments: T.Payment[] = memberships.slice(0, 6).map((m, i) => ({
    id: `pay-${i + 1}`, companyId: m.companyId, membershipId: m.id, provider: i % 2 ? "stripe" : "cinetpay", providerRef: `test_demo_${i + 1}`, amount: 0, currency: i % 2 ? "USD" : "XAF", status: "succeeded", testMode: true, createdAt: rel(-160),
  }));

  const notifications: T.Notification[] = [
    { id: "n-1", userId: "u-buy-2", kind: "message", title: "New message in an Inquiry thread", link: "/messages/t-1", createdAt: rel(-1) },
    { id: "n-2", userId: "u-sup-1", kind: "document", title: "A compliance document expires in 24 days", link: "/dashboard/supplier", createdAt: rel(-1) },
  ];

  return {
    users, companies, plans, memberships, documents, verificationRequests, inspections, categories, products, rfqs, quotes,
    threads, messages, dealRooms, mandates, financeRequests: [], financeOffers: [], serviceRequests: [
      { id: "sr-1", providerCompanyId: "c-svc-1", requesterCompanyId: "c-sup-5", mode: "ocean", details: "1×20' container Abidjan → Newark", status: "quoted", createdAt: rel(-5) },
      { id: "sr-2", providerCompanyId: "c-svc-2", requesterCompanyId: "c-buy-2", mode: "inspection", details: "Pre-shipment inspection, cashew W320", status: "booked", createdAt: rel(-3) },
    ],
    cohorts, modules, enrolments, marketAccess, articles, events, notifications,
    reports: [{ id: "rep-1", reporterUserId: "u-buy-2", threadId: "t-1", reason: "Supplier shared a phone number to move off-platform (demo).", status: "open", createdAt: rel(-5) }],
    audit: [], payments, savedSuppliers: [{ userId: "u-buy-2", companyId: "c-sup-1" }], newsletter: [], enquiries: [],
  };
}
