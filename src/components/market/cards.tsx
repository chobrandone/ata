import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowUpRight, Lock, MapPin, Package, MessageSquare } from "lucide-react";
import { TiltCard } from "@/components/motion";
import { LockedName } from "@/components/brand/locked-name";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { CategoryArt } from "@/components/brand/category-art";
import { Badge } from "@/components/ui/primitives";
import { countryName, flag } from "@/lib/utils";
import type { ProductCard, SupplierCard } from "@/lib/data/queries";

export async function SupplierCardView({ s }: { s: SupplierCard }) {
  const t = await getTranslations();
  const locale = await getLocale();
  const locked = s.name === null;
  return (
    <TiltCard className="rounded-2xl">
      <article data-testid="supplier-card" data-locked={locked} className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="relative h-28 overflow-hidden">
          <CategoryArt id={s.categories[0] ?? "other"} />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <VerificationBadge level={s.level} paused={s.paused} />
            {s.isDemo ? <Badge tone="onDark">{t("common.demoData")}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-display text-lg font-bold leading-snug" data-testid="supplier-name">
            <LockedName name={s.name} lockedLabel={t("gate.locked")} />
          </h3>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5" aria-hidden />
            <span aria-hidden>{flag(s.country)}</span>
            {s.city ? `${s.city}, ` : ""}
            {countryName(s.country, locale)}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {s.categories.map((c) => (
              <Badge key={c} tone="primary">{(t.raw(`categories.${c}`) as string[])[0]}</Badge>
            ))}
          </div>
          {s.capacity ? (
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
              <Package className="size-4 text-primary" aria-hidden /> {s.capacity}
            </p>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            {locked ? (
              <Link href="/membership?audience=buyer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                <Lock className="size-4" aria-hidden /> {t("gate.unlock")}
              </Link>
            ) : (
              <Link href={`/supplier/${s.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary after:absolute after:inset-0 after:content-['']">
                {t("gate.viewProfile")} <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            )}
            {!locked ? <MessageSquare className="size-4 text-muted-foreground" aria-hidden /> : null}
          </div>
        </div>
      </article>
    </TiltCard>
  );
}

export async function ProductCardView({ p }: { p: ProductCard }) {
  const t = await getTranslations();
  const locale = await getLocale();
  return (
    <TiltCard className="rounded-2xl">
      <article data-testid="product-card" className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="relative aspect-[16/10] overflow-hidden">
          <CategoryArt id={p.categoryId} label={(t.raw(`categories.${p.categoryId}`) as string[])[0]} className="transition-transform duration-500 group-hover:scale-105" />
          <div className="absolute left-3 top-3"><VerificationBadge level={p.supplier.level} paused={p.supplier.paused} /></div>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {(t.raw(`categories.${p.categoryId}`) as string[])[0]} · HS {p.hsCode}
          </p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug">
            <Link href={`/marketplace/${p.id}`} className="after:absolute after:inset-0 after:content-[''] hover:text-primary">{p.name}</Link>
          </h3>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">{t("marketplace.origin")}</dt><dd className="font-semibold"><span aria-hidden>{flag(p.originCountry)} </span>{countryName(p.originCountry, locale)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">{t("marketplace.moq")}</dt><dd className="font-semibold">{p.moq}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted-foreground">{t("marketplace.volume")}</dt><dd className="font-semibold">{p.availableVolume}</dd></div>
          </dl>
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
            {p.certifications.map((c) => <Badge key={c} tone="success">{c}</Badge>)}
          </div>
          <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground" data-testid="supplier-name">
            <LockedName name={p.supplier.name} lockedLabel={t("gate.locked")} />
          </p>
        </div>
      </article>
    </TiltCard>
  );
}
