import type { MetadataRoute } from "next";
import { db } from "@/lib/data/store";
import { LEGAL } from "@/lib/content/legal";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const d = db();
  const now = new Date();
  const pages = ["", "/marketplace", "/suppliers", "/for-buyers", "/for-suppliers", "/for-financiers", "/for-logistics", "/academy", "/trade-services", "/deal-room", "/resources", "/membership", "/verification", "/about", "/contact", "/legal", "/signup", "/login"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...d.products.filter((p) => p.published).map((p) => ({ url: `${base}/marketplace/${p.id}`, lastModified: new Date(p.createdAt), priority: 0.6 })),
    ...d.articles.map((a) => ({ url: `${base}/resources/${a.slug}`, lastModified: new Date(a.publishedAt), priority: 0.5 })),
    ...Object.keys(LEGAL).map((k) => ({ url: `${base}/legal/${k}`, lastModified: now, priority: 0.3 })),
  ];
}
