import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Building2, Lock } from "lucide-react";
import { EmptyState, PageHero, Section } from "@/components/sections/common";
import { FilterBar } from "@/components/market/filter-bar";
import { SupplierCardView } from "@/components/market/cards";
import { Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth/session";
import { listedSuppliers, searchSuppliers } from "@/lib/data/queries";
import { db } from "@/lib/data/store";
import { countryName } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketplace");
  return { title: t("directoryTitle"), description: t("directorySub") };
}

export default async function Suppliers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = await getLocale();
  const viewer = await getViewer();
  const suppliers = searchSuppliers(viewer, { q: sp.q, category: sp.category, country: sp.country, minLevel: sp.level ? Number(sp.level) : undefined, ata: sp.level === "4" });
  const categories = db().categories.map((c) => ({ id: c.id, label: (t.raw(`categories.${c.id}`) as string[])[0] }));
  const countries = [...new Set(listedSuppliers().map((c) => c.country))].map((code) => ({ code, label: countryName(code, locale) }));

  return (
    <>
      <PageHero eyebrow={t("nav.marketplace")} title={t("marketplace.directoryTitle")} sub={t("marketplace.directorySub")} />
      <Section className="pt-10">
        <FilterBar categories={categories} countries={countries} />
        <div className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted-foreground" role="status">{suppliers.length} · {t("marketplace.supplier")}</p>
          {!viewer?.canTrade && !viewer?.isStaff ? (
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Lock className="size-4 text-primary" aria-hidden /> {t("home.suppliers.lockedNote")}</p>
          ) : null}
        </div>
        {suppliers.length ? (
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" key={JSON.stringify(sp)}>
            {suppliers.map((s) => <StaggerItem key={s.id}><SupplierCardView s={s} /></StaggerItem>)}
          </Stagger>
        ) : (
          <EmptyState icon={<Building2 />} title={t("marketplace.noResults")} body={t("marketplace.noResultsHelp")} action={<Button asChild variant="outline"><Link href="/suppliers">{t("common.clear")}</Link></Button>} />
        )}
      </Section>
    </>
  );
}
