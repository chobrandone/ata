import "server-only";
import { db } from "./store";
import { isListedSupplier } from "@/lib/domain/access";
import type { Company, Product, Thread, User } from "@/lib/domain/types";
import type { Viewer } from "@/lib/auth/session";

/**
 * Server-side read model. The subscription gate is enforced here: anything that
 * leaves the server for a viewer who cannot trade is anonymised (no company name,
 * no city, no description). Mirrors the RLS policies in supabase/migrations.
 */

export interface SupplierCard {
  id: string;
  name: string | null; // null = locked
  country: string;
  city: string | null;
  level: Company["verificationLevel"];
  checkedAt?: string;
  paused: boolean;
  capacity?: string;
  categories: string[];
  certifications: string[];
  description: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface ProductCard extends Omit<Product, "companyId"> {
  supplier: SupplierCard;
}

const mayUnlock = (v: Viewer | null) => Boolean(v && (v.canTrade || v.isStaff));

export function toSupplierCard(c: Company, viewer: Viewer | null): SupplierCard {
  const open = mayUnlock(viewer) || viewer?.company?.id === c.id;
  return {
    id: c.id,
    name: open ? c.displayName : null,
    country: c.country,
    city: open ? c.city : null,
    level: c.verificationLevel,
    checkedAt: c.verificationCheckedAt,
    paused: c.badgePaused,
    capacity: c.monthlyCapacity,
    categories: c.categories,
    certifications: c.certifications,
    description: open ? c.description : null,
    isDemo: c.isDemo,
    createdAt: c.createdAt,
  };
}

/** Listed suppliers: active, Level 2+, badge not paused. Suspended members never appear. */
export function listedSuppliers(): Company[] {
  return db().companies.filter(isListedSupplier).sort((a, b) => b.verificationLevel - a.verificationLevel);
}

export interface SupplierFilters {
  q?: string;
  category?: string;
  country?: string;
  minLevel?: number;
  ata?: boolean;
}

export function searchSuppliers(viewer: Viewer | null, f: SupplierFilters = {}): SupplierCard[] {
  return listedSuppliers()
    .filter((c) => (f.category ? c.categories.includes(f.category) : true))
    .filter((c) => (f.country ? c.country === f.country : true))
    .filter((c) => (f.minLevel ? c.verificationLevel >= f.minLevel : true))
    .filter((c) => (f.ata ? c.verificationLevel === 4 : true))
    .filter((c) => {
      if (!f.q) return true;
      const q = f.q.toLowerCase();
      // Name search only works for viewers who may see names
      const hay = [c.categories.join(" "), c.certifications.join(" "), mayUnlock(viewer) ? c.displayName : ""].join(" ").toLowerCase();
      return hay.includes(q);
    })
    .map((c) => toSupplierCard(c, viewer));
}

export function searchProducts(viewer: Viewer | null, f: SupplierFilters = {}): ProductCard[] {
  const d = db();
  const listed = new Map(listedSuppliers().map((c) => [c.id, c]));
  return d.products
    .filter((p) => p.published && listed.has(p.companyId))
    .filter((p) => (f.category ? p.categoryId === f.category : true))
    .filter((p) => (f.country ? p.originCountry === f.country : true))
    .filter((p) => (f.minLevel ? listed.get(p.companyId)!.verificationLevel >= f.minLevel : true))
    .filter((p) => (f.ata ? listed.get(p.companyId)!.verificationLevel === 4 : true))
    .filter((p) => (f.q ? `${p.name} ${p.description} ${p.hsCode} ${p.categoryId}`.toLowerCase().includes(f.q.toLowerCase()) : true))
    .sort((a, b) => listed.get(b.companyId)!.verificationLevel - listed.get(a.companyId)!.verificationLevel)
    .map(({ companyId, ...p }) => ({ ...p, supplier: toSupplierCard(listed.get(companyId)!, viewer) }));
}

export function getProduct(viewer: Viewer | null, id: string): ProductCard | null {
  return searchProducts(viewer).find((p) => p.id === id) ?? null;
}

export function getSupplier(viewer: Viewer | null, id: string): { card: SupplierCard; products: ProductCard[] } | null {
  const c = listedSuppliers().find((x) => x.id === id);
  if (!c) return null;
  return { card: toSupplierCard(c, viewer), products: searchProducts(viewer).filter((p) => p.supplier.id === id) };
}

/* ───────── Messaging ───────── */

/**
 * RFQ threads hold one buyer and several competing suppliers. A supplier sees only the
 * buyer, the trade desk and itself, never a competitor's name, quote or messages.
 * Suspended members are hidden from everyone but staff.
 */
export function canSeeCompanyInThread(viewer: Viewer, t: Thread, companyId: string | undefined): boolean {
  if (viewer.isStaff || !companyId || companyId === viewer.company?.id) return true;
  const d = db();
  if (d.companies.find((c) => c.id === companyId)?.state === "suspended") return false;
  if (t.kind !== "rfq") return true;
  const buyerId = d.rfqs.find((r) => r.id === t.rfqId)?.buyerCompanyId ?? t.participantCompanyIds[0];
  return viewer.company?.id === buyerId || companyId === buyerId;
}

export function threadsFor(viewer: Viewer): Thread[] {
  const d = db();
  const list = viewer.isStaff
    ? d.threads
    : d.threads.filter((t) => viewer.company && t.participantCompanyIds.includes(viewer.company.id));
  const open = (t: Thread) => {
    const others = t.participantCompanyIds.filter((c) => c !== viewer.company?.id);
    return viewer.isStaff || !others.length || others.some((c) => canSeeCompanyInThread(viewer, t, c));
  };
  return list.filter(open).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
}

export function unreadCount(viewer: Viewer): number {
  if (!viewer.company) return 0;
  const d = db();
  const cid = viewer.company.id;
  return threadsFor(viewer).reduce((n, t) => {
    const readAt = t.readAt[cid] ?? "";
    return n + d.messages.filter((m) => m.threadId === t.id && m.senderCompanyId !== cid && m.createdAt > readAt && canSeeCompanyInThread(viewer, t, m.senderCompanyId)).length;
  }, 0);
}

export function canViewThread(viewer: Viewer, t: Thread) {
  return viewer.isStaff || Boolean(viewer.company && t.participantCompanyIds.includes(viewer.company.id));
}

export function companyById(id: string | undefined) {
  return id ? db().companies.find((c) => c.id === id) : undefined;
}

export function userById(id: string): User | undefined {
  return db().users.find((u) => u.id === id);
}

export function dashboardHref(v: Viewer): string {
  if (v.isStaff) return "/admin";
  const roles = v.company?.roles ?? [];
  if (roles.includes("supplier")) return "/dashboard/supplier";
  if (roles.includes("local_buyer") || roles.includes("international_buyer")) return "/dashboard/buyer";
  if (roles.includes("financier")) return "/dashboard/financier";
  if (roles.includes("service_provider")) return "/dashboard/provider";
  if (roles.includes("trainee")) return "/dashboard/academy";
  return "/onboarding";
}
