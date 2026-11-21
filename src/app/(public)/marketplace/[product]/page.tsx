import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Factory, MapPin, ShieldCheck } from "lucide-react";
import { CategoryArt } from "@/components/brand/category-art";
import { LockedName } from "@/components/brand/locked-name";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { ContactActions } from "@/components/market/contact-actions";
import { ProductCardView } from "@/components/market/cards";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Badge, Card } from "@/components/ui/primitives";
import { getViewer } from "@/lib/auth/session";
import { getProduct, searchProducts } from "@/lib/data/queries";
import { countryName, flag } from "@/lib/utils";

type Params = Promise<{ product: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { product } = await params;
  const p = getProduct(null, product);
  if (!p) return {};
  return { title: p.name, description: `${p.description} HS ${p.hsCode}. MOQ ${p.moq}.`, openGraph: { title: p.name, description: p.description } };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { product } = await params;
  const viewer = await getViewer();
  const p = getProduct(viewer, product);
  if (!p) notFound();
  const t = await getTranslations();
  const locale = await getLocale();
  const related = searchProducts(viewer, { category: p.categoryId }).filter((x) => x.id !== p.id).slice(0, 3);
  const canChat = Boolean(viewer?.canTrade);
  const blocker = viewer?.blocker ? t(`gate.blockers.${viewer.blocker}`) : viewer ? undefined : t("gate.blockers.no_account");

  const specs: [string, string][] = [
    [t("marketplace.origin"), `${flag(p.originCountry)} ${countryName(p.originCountry, locale)}`],
    [t("marketplace.hs"), p.hsCode],
    [t("marketplace.volume"), p.availableVolume],
    [t("marketplace.moq"), p.moq],
    [t("common.category"), (t.raw(`categories.${p.categoryId}`) as string[])[0]],
  ];

  return (
    <div className="pb-24 pt-32 sm:pt-36">
      <div className="container-x">
        <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" aria-hidden /> {t("marketplace.title")}</Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-lift">
              <CategoryArt id={p.categoryId} label={p.name} />
              <div className="absolute left-4 top-4"><VerificationBadge level={p.supplier.level} paused={p.supplier.paused} /></div>
            </div>
            <h1 className="mt-8 font-display text-3xl font-extrabold sm:text-4xl">{p.name}</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{p.description}</p>
            <h2 className="mt-10 font-display text-xl font-bold">{t("marketplace.specs")}</h2>
            <dl className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
              {specs.map(([k, v]) => (
                <div key={k} className="bg-surface p-4"><dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>
              ))}
              <div className="bg-surface p-4 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("marketplace.certs")}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">{p.certifications.length ? p.certifications.map((c) => <Badge key={c} tone="success"><ShieldCheck aria-hidden />{c}</Badge>) : "—"}</dd>
              </div>
            </dl>
          </Reveal>
          <Reveal delay={0.1} className="lg:sticky lg:top-28 lg:self-start">
            <Card className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("marketplace.supplier")}</p>
              <p className="mt-2 font-display text-xl font-bold" data-testid="supplier-name"><LockedName name={p.supplier.name} lockedLabel={t("gate.locked")} /></p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" aria-hidden /> {p.supplier.city ? `${p.supplier.city}, ` : ""}{countryName(p.supplier.country, locale)}</p>
              <div className="mt-4"><VerificationBadge level={p.supplier.level} checkedAt={p.supplier.checkedAt} paused={p.supplier.paused} showDate /></div>
              {p.supplier.capacity ? <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold"><Factory className="size-4 text-primary" aria-hidden /> {p.supplier.capacity}</p> : null}
              <div className="mt-6 border-t border-border pt-6">
                <ContactActions supplierId={p.supplier.id} productId={p.id} canChat={canChat} blockerText={blocker} isOwn={viewer?.company?.id === p.supplier.id} />
              </div>
              {p.supplier.name ? (
                <Link href={`/supplier/${p.supplier.id}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">{t("gate.viewProfile")}</Link>
              ) : null}
              <p className="mt-6 rounded-xl bg-muted p-3 text-xs text-muted-foreground">{t("chat.banner")}</p>
            </Card>
          </Reveal>
        </div>
        {related.length ? (
          <section className="mt-20">
            <h2 className="font-display text-2xl font-extrabold">{(t.raw(`categories.${p.categoryId}`) as string[])[0]}</h2>
            <Stagger className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => <StaggerItem key={r.id}><ProductCardView p={r} /></StaggerItem>)}
            </Stagger>
          </section>
        ) : null}
      </div>
    </div>
  );
}
