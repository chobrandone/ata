import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Banknote, FileCheck2, Landmark, ShieldCheck, Umbrella } from "lucide-react";
import { AudiencePage } from "@/components/sections/audience";
import { Section, SectionHeading } from "@/components/sections/common";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { INSTRUMENTS } from "@/lib/domain/finance";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("audience.financiers");
  return { title: t("eyebrow"), description: t("sub") };
}

const icons = [Banknote, FileCheck2, Landmark, ShieldCheck, Umbrella];

export default async function ForFinanciers() {
  const t = await getTranslations();
  return (
    <AudiencePage ns="financiers" ctaHref="/signup?role=financier" secondary={{ label: t("nav.dealRoom"), href: "/deal-room" }}>
      <Section tone="surface" id="instruments">
        <SectionHeading eyebrow={t("audience.financiers.instruments")} title={t("nav.items.tradeFinance.0")} sub={t("dealRoom.disclaimer")} />
        <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {INSTRUMENTS.map((k, i) => {
            const Icon = icons[i];
            return (
              <StaggerItem key={k}>
                <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-background p-5">
                  <Icon className="size-6 text-primary" aria-hidden />
                  <p className="font-display font-bold leading-snug">{t(`instruments.${k}`)}</p>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
        <Reveal className="mt-10 grid gap-4 md:grid-cols-4">
          {(t.raw("dealRoom.how") as [string, string][]).map(([title, body], i) => (
            <div key={title} className="rounded-2xl border border-border bg-background p-5">
              <span className="font-display text-sm font-extrabold text-primary">0{i + 1}</span>
              <p className="mt-1 font-display font-bold">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </Reveal>
      </Section>
    </AudiencePage>
  );
}
