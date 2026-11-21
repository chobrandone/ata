import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Clock, Mail, MapPin } from "lucide-react";
import { PageHero, Section } from "@/components/sections/common";
import { Reveal } from "@/components/motion";
import { Card } from "@/components/ui/primitives";
import { EnquiryForm } from "@/components/contact/enquiry-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contact");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function Contact() {
  const t = await getTranslations("contact");
  const items = [[MapPin, t("office"), t("address")], [Mail, t("email"), t("emailValue")], [Clock, "", t("hours")]] as const;
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} sub={t("sub")} />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <ul className="space-y-3">
              {items.map(([Icon, label, value], i) => (
                <li key={i} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden /></span>
                  <div>{label ? <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p> : null}<p className="mt-0.5 font-semibold">{value}</p></div>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <Card id="enquiry" className="p-6 sm:p-8"><EnquiryForm /></Card>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
