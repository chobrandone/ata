import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AudiencePage } from "@/components/sections/audience";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audience.logistics");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function ForLogistics() {
  const t = await getTranslations();
  return <AudiencePage ns="logistics" ctaHref="/signup?role=service_provider" secondary={{ label: t("nav.items.services.0"), href: "/trade-services" }} />;
}
