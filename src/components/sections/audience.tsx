import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Magnetic, Stagger, StaggerItem, TiltCard } from "@/components/motion";
import { PageHero, Section, SectionHeading } from "./common";

/** Shared layout for the four audience pages: hero, six benefits, optional extra, CTA. */
export async function AudiencePage({ ns, ctaHref, secondary, children }: { ns: "buyers" | "suppliers" | "financiers" | "logistics"; ctaHref: string; secondary?: { label: string; href: string }; children?: React.ReactNode }) {
  const t = await getTranslations(`audience.${ns}`);
  const tc = await getTranslations("common");
  const benefits = t.raw("benefits") as [string, string][];
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} sub={t("sub")}>
        <Magnetic><Button asChild size="lg" variant="gold"><Link href={ctaHref}>{t("cta")} <ArrowRight aria-hidden /></Link></Button></Magnetic>
        {secondary ? <Button asChild size="lg" variant="glass"><Link href={secondary.href}>{secondary.label}</Link></Button> : null}
      </PageHero>
      <Section>
        <SectionHeading eyebrow={t("eyebrow")} title={tc("learnMore")} className="sr-only" />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(([title, body], i) => (
            <StaggerItem key={title}>
              <TiltCard className="rounded-2xl">
                <div className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-success-soft text-success-foreground"><Check className="size-5" aria-hidden /></span>
                  <h2 className="mt-4 font-display text-lg font-bold">{title}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{body}</p>
                  <span aria-hidden className="mt-auto pt-4 font-display text-xs font-extrabold text-primary/30">0{i + 1}</span>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
      {children}
    </>
  );
}
