import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AudiencePage } from "@/components/sections/audience";
import { Section, SectionHeading } from "@/components/sections/common";
import { Stagger, StaggerItem } from "@/components/motion";
import { SupplierCardView } from "@/components/market/cards";
import { getViewer } from "@/lib/auth/session";
import { searchSuppliers } from "@/lib/data/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audience.buyers");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function ForBuyers() {
  const t = await getTranslations();
  const suppliers = searchSuppliers(await getViewer()).slice(0, 3);
  return (
    <AudiencePage ns="buyers" ctaHref="/membership?audience=buyer" secondary={{ label: t("nav.items.findSuppliers.0"), href: "/suppliers" }}>
      <Section tone="surface">
        <SectionHeading eyebrow={t("home.suppliers.eyebrow")} title={t("home.suppliers.title")} sub={t("home.suppliers.sub")} />
        <Stagger className="grid gap-5 md:grid-cols-3">
          {suppliers.map((s) => <StaggerItem key={s.id}><SupplierCardView s={s} /></StaggerItem>)}
        </Stagger>
      </Section>
    </AudiencePage>
  );
}
