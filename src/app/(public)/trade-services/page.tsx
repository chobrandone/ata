import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ClipboardCheck, FileCheck2, Plane, Scale, Ship, TrainFront, Truck } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { Stagger, StaggerItem, TiltCard } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { RequestServiceDialog } from "@/components/dashboard/forms";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audience.logistics");
  return { title: "Trade services", description: t("sub") };
}

const modes = [
  ["road", Truck], ["rail", TrainFront], ["ocean", Ship], ["air", Plane], ["inspection", ClipboardCheck], ["documentation", FileCheck2], ["compliance", Scale],
] as const;

export default async function TradeServices() {
  const t = await getTranslations();
  const viewer = await getViewer();
  const providers = db().companies.filter((c) => c.roles.includes("service_provider") && c.state === "active");
  return (
    <>
      <PageHero eyebrow={t("home.pillars.services.0")} title={t("home.pillars.services.0")} sub={t("home.pillars.services.1")}>
        <Button asChild size="lg" variant="gold"><Link href="/signup?role=service_provider">{t("audience.logistics.cta")}</Link></Button>
      </PageHero>
      <Section id="freight">
        <SectionHeading eyebrow={t("nav.items.freight.0")} title={t("audience.logistics.title")} />
        <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {modes.map(([k, Icon]) => (
            <StaggerItem key={k}>
              <TiltCard className="rounded-2xl">
                <div id={k === "inspection" ? "inspection" : undefined} className="flex h-full flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-center">
                  <Icon className="size-7 text-primary" aria-hidden />
                  <span className="font-semibold">{t(`audience.logistics.modes.${k}`)}</span>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
      <Section tone="surface">
        <SectionHeading eyebrow={t("nav.items.services.0")} title={t("audience.logistics.eyebrow")} />
        <div className="grid gap-4 md:grid-cols-2">
          {providers.map((p) => (
            <div key={p.id} className="flex flex-col-reverse items-start justify-between gap-4 rounded-2xl border border-border bg-background p-6 sm:flex-row">
              <div>
                <p className="font-display text-lg font-bold">{p.displayName}</p>
                <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                <Badge tone="neutral" className="mt-3">{t("common.demoData")}</Badge>
                <div className="mt-4">
                  {viewer?.canTrade && viewer.company?.id !== p.id
                    ? <RequestServiceDialog providerCompanyId={p.id} providerName={p.displayName} />
                    : !viewer ? <Button asChild size="sm" variant="outline"><Link href="/membership">{t("service.request")}</Link></Button> : null}
                </div>
              </div>
              <VerificationBadge level={p.verificationLevel} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
