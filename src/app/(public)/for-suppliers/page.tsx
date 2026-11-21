import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AudiencePage } from "@/components/sections/audience";
import { Section, SectionHeading } from "@/components/sections/common";
import { LevelProgression } from "@/components/brand/level-progression";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audience.suppliers");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function ForSuppliers() {
  const t = await getTranslations();
  return (
    <AudiencePage ns="suppliers" ctaHref="/signup?role=supplier" secondary={{ label: t("nav.items.supplierRegistration.0"), href: "/verification" }}>
      <Section tone="surface">
        <SectionHeading eyebrow={t("verificationPage.eyebrow")} title={t("levels.title")} sub={t("levels.sub")} />
        <LevelProgression levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} />
      </Section>
    </AudiencePage>
  );
}
