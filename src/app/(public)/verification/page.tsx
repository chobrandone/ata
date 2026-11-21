import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { LevelProgression } from "@/components/brand/level-progression";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("verificationPage");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function Verification() {
  const t = await getTranslations();
  return (
    <>
      <PageHero eyebrow={t("verificationPage.eyebrow")} title={t("verificationPage.title")} sub={t("verificationPage.sub")}>
        <Button asChild size="lg" variant="gold"><Link href="/signup">{t("verificationPage.cta")}</Link></Button>
      </PageHero>
      <Section>
        <SectionHeading eyebrow={t("levels.title")} title={t("levels.title")} sub={t("levels.sub")} />
        <Reveal><Card className="p-6 sm:p-10"><LevelProgression levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} /></Card></Reveal>
      </Section>
      <Section tone="surface">
        <SectionHeading eyebrow={t("verificationPage.rulesTitle")} title={t("verificationPage.rulesTitle")} />
        <Stagger className="grid gap-3 sm:grid-cols-2">
          {(t.raw("verificationPage.rules") as string[]).map((r) => (
            <StaggerItem key={r}><p className="flex items-start gap-3 rounded-2xl border border-border bg-background p-5 font-medium"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />{r}</p></StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
