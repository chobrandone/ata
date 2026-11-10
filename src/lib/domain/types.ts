export type AccountState = "registered" | "pending" | "active" | "suspended";
export type MemberRole =
  | "supplier"
  | "local_buyer"
  | "international_buyer"
  | "trainee"
  | "financier"
  | "service_provider";
export type StaffRole = "admin" | "verification_officer" | "trade_desk";
export type VerificationLevel = 1 | 2 | 3 | 4;
export type ThreadKind = "inquiry" | "rfq" | "deal_room" | "finance" | "support";
export type MessageKind = "text" | "quote" | "sample_request" | "purchase_order" | "document" | "system";
export type FinanceInstrument =
  | "pre_export"
  | "invoice_discounting"
  | "letter_of_credit"
  | "import_inventory"
  | "guarantee_insurance";
export type Currency = "XAF" | "USD" | "EUR";
export type Locale = "en" | "fr";

export interface User {
  id: string;
  email: string;
  fullName: string;
  /** Demo-only password hash (sha256). Supabase Auth replaces this in production. */
  passwordHash: string;
  companyId?: string;
  staffRole?: StaffRole;
  locale: Locale;
  createdAt: string;
}

export interface Company {
  id: string;
  legalName: string;
  displayName: string;
  country: string; // ISO-2
  city: string;
  description: string;
  roles: MemberRole[];
  state: AccountState;
  verificationLevel: VerificationLevel;
  verificationCheckedAt?: string;
  badgePaused: boolean;
  monthlyCapacity?: string;
  categories: string[];
  certifications: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface Plan {
  id: string;
  audience: MemberRole | "visitor" | "pending";
  priceXaf: number | null;
  priceUsd: number | null;
  priceEur: number | null;
  period: "month" | "year" | "free";
  featured?: boolean;
  sort: number;
}

export interface Membership {
  id: string;
  companyId: string;
  planId: string;
  paid: boolean;
  approvedAt?: string;
  approvedBy?: string;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
}

export interface DocumentRec {
  id: string;
  companyId: string;
  kind: "business_registration" | "tax_id" | "proof_of_address" | "certificate" | "compliance" | "facility_photos";
  fileName: string;
  expiresAt?: string;
  status: "pending" | "accepted" | "rejected" | "expired";
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  companyId: string;
  targetLevel: VerificationLevel;
  status: "submitted" | "in_review" | "approved" | "rejected" | "needs_info";
  notes?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface Inspection {
  id: string;
  companyId: string;
  scheduledFor: string;
  outcome?: "passed" | "failed" | "rescheduled";
}

export interface Category {
  id: string;
  hsChapter: string;
  image: string;
  sort: number;
}

export interface Product {
  id: string;
  companyId: string;
  categoryId: string;
  name: string;
  description: string;
  originCountry: string;
  hsCode: string;
  availableVolume: string;
  moq: string;
  certifications: string[];
  image: string;
  published: boolean;
  createdAt: string;
}

export interface Rfq {
  id: string;
  buyerCompanyId: string;
  categoryId: string;
  title: string;
  details: string;
  quantity: string;
  incoterm: string;
  destination: string;
  closesAt: string;
  status: "open" | "closed" | "awarded";
  threadId?: string;
  createdAt: string;
}

export interface Quote {
  id: string;
  rfqId: string;
  supplierCompanyId: string;
  unitPrice: number;
  currency: Currency;
  unit: string;
  incoterm: string;
  leadTimeDays: number;
  notes: string;
  createdAt: string;
}

export interface Thread {
  id: string;
  kind: ThreadKind;
  subject: string;
  participantCompanyIds: string[];
  rfqId?: string;
  frozen: boolean;
  createdAt: string;
  lastMessageAt: string;
  /** Per-company last-read timestamp for read receipts */
  readAt: Record<string, string>;
  /** Finance threads open only with the member's consent */
  consentAt?: string;
}

export interface Attachment {
  name: string;
  size: number;
  type: string;
  dataUrl?: string;
}

export interface Message {
  id: string;
  threadId: string;
  senderUserId: string;
  senderCompanyId?: string;
  kind: MessageKind;
  body: string;
  /** Unmasked text — visible to staff only */
  originalBody?: string;
  payload?: Record<string, unknown>;
  attachments: Attachment[];
  flags: string[];
  lang: Locale;
  isStaff?: boolean;
  createdAt: string;
}

export interface DealRoom {
  id: string;
  threadId: string;
  buyerCompanyId: string;
  supplierCompanyId: string;
  contractValueUsd: number;
  productSummary: string;
  stage: "negotiation" | "contract" | "samples" | "inspection" | "shipment" | "completed";
  milestones: { id: string; label: string; dueOn: string; doneAt?: string }[];
  createdAt: string;
}

export interface FinanceMandate {
  id: string;
  financierCompanyId: string;
  minAmountUsd: number;
  maxAmountUsd: number;
  sectors: string[];
  countries: string[];
  instruments: FinanceInstrument[];
  minVerificationLevel: VerificationLevel;
  requiresAtaCertificate: boolean;
  riskNotes: string;
  active: boolean;
}

export interface FinanceRequest {
  id: string;
  dealRoomId?: string;
  requesterCompanyId: string;
  instrument: FinanceInstrument;
  amountUsd: number;
  sector: string;
  country: string;
  consentAt: string;
  recipientFinancierIds: string[];
  dealPack: Record<string, unknown>;
  createdAt: string;
}

export interface FinanceOffer {
  id: string;
  requestId: string;
  financierCompanyId: string;
  amountUsd: number;
  ratePct: number;
  tenorDays: number;
  terms: string;
  status: "sent" | "accepted" | "declined";
  createdAt: string;
}

export interface ServiceRequest {
  id: string;
  providerCompanyId: string;
  requesterCompanyId: string;
  mode: string;
  details: string;
  status: "requested" | "quoted" | "booked" | "completed";
  createdAt: string;
}

export interface Cohort {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  format: string;
  seats: number;
  seatsTaken: number;
  priceXaf: number | null;
}

export interface AcademyModule {
  id: string;
  key: string;
  sort: number;
  liveSessionAt: string;
}

export interface Enrolment {
  id: string;
  cohortId: string;
  userId: string;
  completedModules: string[];
  certificateSerial?: string;
  createdAt: string;
}

export interface MarketAccessRule {
  country: string;
  countryName: string;
  agoa: "eligible" | "not_eligible" | "under_review" | "not_applicable";
  afcfta: "trading" | "ratified" | "signed" | "not_signed";
  euScheme: string | null;
  notes: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  slug: string;
  kind: "insight" | "guide" | "news";
  titleEn: string;
  titleFr: string;
  summaryEn: string;
  summaryFr: string;
  bodyEn: string;
  bodyFr: string;
  publishedAt: string;
}

export interface EventRec {
  id: string;
  kind: "event" | "webinar" | "cohort";
  titleEn: string;
  titleFr: string;
  startsAt: string;
  location: string;
}

export interface Notification {
  id: string;
  userId: string;
  kind: string;
  title: string;
  link?: string;
  readAt?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterUserId: string;
  threadId?: string;
  subjectCompanyId?: string;
  reason: string;
  status: "open" | "investigating" | "closed";
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface Payment {
  id: string;
  companyId: string;
  membershipId?: string;
  provider: "flutterwave" | "cinetpay" | "stripe";
  providerRef: string;
  amount: number;
  currency: Currency;
  status: "pending" | "succeeded" | "failed";
  testMode: true;
  createdAt: string;
}
