import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Gem, Lock, ShieldAlert } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { Reveal, Stagger, StaggerItem, TiltCard } from "@/components/motion";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { CategoryArt } from "@/components/brand/category-art";
import { INSTRUMENTS } from "@/lib/domain/finance";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dealRoom");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function DealRoom() {
  const t = await getTranslations();
  const opps = t.raw("dealRoom.opportunities") as [string, string, string][];
  return (
    <>
      <PageHero eyebrow={t("dealRoom.eyebrow")} title={t("dealRoom.title")} sub={t("dealRoom.sub")}>
        <Button asChild size="lg" variant="gold"><Link href="/membership">{t("hero.ctaSecondary")} <ArrowRight aria-hidden /></Link></Button>
        <Button asChild size="lg" variant="glass"><Link href="/for-financiers">{t("topStrip.financiers")}</Link></Button>
      </PageHero>
      <Section>
        <SectionHeading eyebrow={t("home.how.eyebrow")} title={t("chat.requestFinance")} />
        <Stagger className="grid gap-4 md:grid-cols-4">
          {(t.raw("dealRoom.how") as [string, string][]).map(([title, body], i) => (
            <StaggerItem key={title}>
              <div className="relative h-full rounded-2xl border border-border bg-surface p-6">
                <span className="font-display text-5xl font-extrabold text-primary/15">0{i + 1}</span>
                <h3 className="mt-2 font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{body}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-8 flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-5 text-sm text-warning-foreground">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p><strong>{t("dealRoom.disclaimer")}</strong> {t("dealRoom.eligibility")}</p>
        </Reveal>
      </Section>
      <Section tone="surface" id="funding">
        <SectionHeading eyebrow={t("dealRoom.funding")} title={t("audience.financiers.instruments")} />
        <div className="flex flex-wrap gap-2">
          {INSTRUMENTS.map((k) => <Badge key={k} tone="primary" className="px-4 py-2 text-sm">{t(`instruments.${k}`)}</Badge>)}
        </div>
      </Section>
      <Section id="investment">
        <SectionHeading eyebrow={t("dealRoom.investment")} title={t("dealRoom.investment")} sub={t("dealRoom.investmentSub")} />
        <Stagger className="grid gap-5 md:grid-cols-3">
          {opps.map(([title, meta, ask], i) => (
            <StaggerItem key={title}>
              <TiltCard className="rounded-2xl">
                <Card className="h-full overflow-hidden">
                  <div className="h-32"><CategoryArt id={["cocoa", "fruits", "other"][i]} /></div>
                  <div className="p-6">
                    <Badge tone="neutral">{t("common.demoData")}</Badge>
                    <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{meta}</p>
                    <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><Gem className="size-4" aria-hidden /> {ask}</p>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" aria-hidden /> {t("gate.lockedHelp")}</p>
                  </div>
                </Card>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
