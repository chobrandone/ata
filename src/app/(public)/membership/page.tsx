import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { ComparisonTable, PlanCards } from "@/components/membership/plans";
import { SignupForm } from "@/components/auth/forms";
import { Accordion } from "@/components/ui/overlays";
import { Reveal } from "@/components/motion";
import { Card } from "@/components/ui/primitives";
import { db } from "@/lib/data/store";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("membership");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function Membership({ searchParams }: { searchParams: Promise<{ audience?: string }> }) {
  const { audience } = await searchParams;
  const t = await getTranslations();
  const plans = [...db().plans].sort((a, b) => a.sort - b.sort);
  return (
    <>
      <PageHero eyebrow={t("membership.eyebrow")} title={t("membership.title")} sub={t("membership.sub")} />
      <Section className="pt-12">
        <PlanCards plans={plans} initialAudience={audience} />
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-success" aria-hidden />{t("membership.faq.4.1")}</p>
      </Section>
      <Section tone="surface">
        <SectionHeading eyebrow={t("membership.compare")} title={t("membership.compare")} />
        <Reveal><ComparisonTable plans={plans} /></Reveal>
      </Section>
      <Section id="apply">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <SectionHeading eyebrow={t("membership.applyTitle")} title={t("membership.applyTitle")} sub={t("membership.applySub")} className="mb-0" />
          <Reveal><Card className="p-6 sm:p-8"><SignupForm compact /></Card></Reveal>
        </div>
      </Section>
      <Section tone="surface">
        <SectionHeading align="center" eyebrow="FAQ" title={t("membership.faqTitle")} />
        <Reveal className="mx-auto max-w-3xl"><Accordion items={t.raw("membership.faq") as [string, string][]} /></Reveal>
      </Section>
    </>
  );
}
