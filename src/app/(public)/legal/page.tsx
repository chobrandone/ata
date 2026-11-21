import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, FileText } from "lucide-react";
import { PageHero, Section } from "@/components/sections/common";
import { Stagger, StaggerItem } from "@/components/motion";
import { LEGAL } from "@/lib/content/legal";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: t("title") };
}

export default async function LegalIndex() {
  const t = await getTranslations("legal");
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  return (
    <>
      <PageHero eyebrow={t("title")} title={t("title")} sub={t("draft")} />
      <Section>
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {Object.entries(LEGAL).map(([slug, doc]) => (
            <StaggerItem key={slug}>
              <Link href={`/legal/${slug}`} className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-6 transition-shadow hover:shadow-lift">
                <FileText className="size-6 text-primary" aria-hidden />
                <span className="flex-1 font-display text-lg font-bold">{doc[locale].title}</span>
                <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
