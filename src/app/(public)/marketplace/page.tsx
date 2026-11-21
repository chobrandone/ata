import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Lock, PackageSearch } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/sections/common";
import { FilterBar } from "@/components/market/filter-bar";
import { ProductCardView } from "@/components/market/cards";
import { Stagger, StaggerItem } from "@/components/motion";
import { CategoryArt } from "@/components/brand/category-art";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth/session";
import { listedSuppliers, searchProducts } from "@/lib/data/queries";
import { db } from "@/lib/data/store";
import { countryName, cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketplace");
  return { title: t("title"), description: t("sub") };
}

type SP = Promise<Record<string, string | undefined>>;

export default async function Marketplace({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = await getLocale();
  const viewer = await getViewer();
  const products = searchProducts(viewer, { q: sp.q, category: sp.category, country: sp.country, minLevel: sp.level ? Number(sp.level) : undefined, ata: sp.level === "4" });
  const categories = db().categories.map((c) => ({ id: c.id, label: (t.raw(`categories.${c.id}`) as string[])[0] }));
  const countries = [...new Set(listedSuppliers().map((c) => c.country))].map((code) => ({ code, label: countryName(code, locale) }));

  return (
    <>
      <PageHero eyebrow={t("nav.marketplace")} title={t("marketplace.title")} sub={t("marketplace.sub")} />
      <Section className="pt-10" id="categories">
        <nav aria-label={t("nav.items.categories.0")} className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          <Link href="/marketplace" className={cn("inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors", !sp.category ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary/40")}>
            {t("marketplace.allCategories")}
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/marketplace?category=${c.id}`} aria-current={sp.category === c.id ? "page" : undefined} className={cn("inline-flex h-10 shrink-0 items-center gap-2 rounded-full border pl-1 pr-4 text-sm font-semibold transition-colors", sp.category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary/40")}>
              <span className="size-8 overflow-hidden rounded-full"><CategoryArt id={c.id} /></span>
              {c.label}
            </Link>
          ))}
        </nav>
        <FilterBar categories={categories} countries={countries} />
        <div className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted-foreground" role="status">{t("marketplace.results", { count: products.length })}</p>
          {!viewer?.canTrade && !viewer?.isStaff ? (
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Lock className="size-4 text-primary" aria-hidden /> {t("home.suppliers.lockedNote")} <Link href="/membership?audience=buyer" className="font-semibold text-primary hover:underline">{t("gate.unlock")}</Link></p>
          ) : null}
        </div>
        {products.length ? (
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" key={JSON.stringify(sp)}>
            {products.map((p) => <StaggerItem key={p.id}><ProductCardView p={p} /></StaggerItem>)}
          </Stagger>
        ) : (
          <EmptyState icon={<PackageSearch />} title={t("marketplace.noResults")} body={t("marketplace.noResultsHelp")} action={<Button asChild variant="outline"><Link href="/marketplace">{t("common.clear")}</Link></Button>} />
        )}
      </Section>
    </>
  );
}
