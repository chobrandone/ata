import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Factory, Lock, MapPin, ShieldCheck } from "lucide-react";
import { CategoryArt } from "@/components/brand/category-art";
import { LockedName } from "@/components/brand/locked-name";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { LevelProgression } from "@/components/brand/level-progression";
import { ContactActions } from "@/components/market/contact-actions";
import { ProductCardView } from "@/components/market/cards";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { SaveSupplierButton } from "@/components/dashboard/forms";
import { db } from "@/lib/data/store";
import { getViewer } from "@/lib/auth/session";
import { getSupplier } from "@/lib/data/queries";
import { countryName, flag, formatDate } from "@/lib/utils";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const s = getSupplier(null, id);
  // Public metadata never includes the protected name
  return s ? { title: `Verified supplier · ${countryName(s.card.country, "en")}`, robots: { index: false } } : {};
}

export default async function SupplierPage({ params }: { params: Params }) {
  const { id } = await params;
  const viewer = await getViewer();
  const s = getSupplier(viewer, id);
  if (!s) notFound();
  const t = await getTranslations();
  const locale = await getLocale();
  const { card } = s;
  const locked = card.name === null;
  const blocker = viewer?.blocker ? t(`gate.blockers.${viewer.blocker}`) : viewer ? undefined : t("gate.blockers.no_account");

  return (
    <div className="pb-24">
      <section className="hero-surface mesh-navy relative overflow-hidden pb-14 pt-36 text-white">
        <div aria-hidden className="absolute inset-0 opacity-25"><CategoryArt id={card.categories[0] ?? "other"} /></div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/80 to-navy-900/40" />
        <div className="container-x relative">
          <Link href="/suppliers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 hover:text-white"><ArrowLeft className="size-4" aria-hidden /> {t("marketplace.directoryTitle")}</Link>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <VerificationBadge level={card.level} paused={card.paused} />
            {card.isDemo ? <Badge tone="onDark">{t("common.demoData")}</Badge> : null}
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-5xl" data-testid="supplier-name"><LockedName name={card.name} lockedLabel={t("gate.locked")} /></h1>
          <p className="mt-3 inline-flex items-center gap-2 text-white/75"><MapPin className="size-4" aria-hidden /> <span aria-hidden>{flag(card.country)}</span> {card.city ? `${card.city}, ` : ""}{countryName(card.country, locale)}</p>
        </div>
      </section>
      <div className="container-x mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-10">
          {locked ? (
            <Reveal>
              <Card className="flex flex-col items-start gap-4 border-primary/25 bg-primary/5 p-6 sm:flex-row sm:items-center">
                <Lock className="size-8 shrink-0 text-primary" aria-hidden />
                <p className="text-sm">{t("gate.lockedHelp")}</p>
                <Button asChild className="sm:ml-auto"><Link href="/membership?audience=buyer">{t("gate.unlock")}</Link></Button>
              </Card>
            </Reveal>
          ) : (
            <Reveal>
              <h2 className="font-display text-xl font-bold">{t("marketplace.aboutSupplier")}</h2>
              <p className="mt-3 text-muted-foreground">{card.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t("marketplace.since", { date: formatDate(card.createdAt, locale, { month: "long", year: "numeric" }) })}</p>
            </Reveal>
          )}
          <Reveal>
            <h2 className="font-display text-xl font-bold">{t("marketplace.facility")}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {card.capacity ? <Badge tone="primary"><Factory aria-hidden /> {card.capacity}</Badge> : null}
              {card.certifications.map((c) => <Badge key={c} tone="success"><ShieldCheck aria-hidden /> {c}</Badge>)}
            </div>
            <Card className="mt-6 p-6">
              <LevelProgression current={card.level} levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} />
            </Card>
          </Reveal>
          <section>
            <h2 className="font-display text-xl font-bold">{t("marketplace.products")}</h2>
            <Stagger className="mt-4 grid gap-5 sm:grid-cols-2">
              {s.products.map((p) => <StaggerItem key={p.id}><ProductCardView p={p} /></StaggerItem>)}
            </Stagger>
          </section>
        </div>
        <Reveal delay={0.1} className="lg:sticky lg:top-28 lg:self-start">
          <Card className="p-6">
            <VerificationBadge level={card.level} checkedAt={card.checkedAt} paused={card.paused} showDate />
            <div className="mt-6"><ContactActions supplierId={card.id} canChat={Boolean(viewer?.canTrade)} blockerText={blocker} isOwn={viewer?.company?.id === card.id} /></div>
            {viewer?.canTrade && viewer.company?.id !== card.id ? <div className="mt-2"><SaveSupplierButton companyId={card.id} saved={db().savedSuppliers.some((x) => x.userId === viewer.user.id && x.companyId === card.id)} /></div> : null}
            <p className="mt-6 rounded-xl bg-muted p-3 text-xs text-muted-foreground">{t("chat.banner")}</p>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
