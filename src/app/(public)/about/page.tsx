import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Compass, Target } from "lucide-react";
import { PageHero, Section } from "@/components/sections/common";
import { Reveal, Stagger, StaggerItem, TiltCard } from "@/components/motion";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  return { title: t("eyebrow"), description: t("body") };
}

export default async function About() {
  const t = await getTranslations("about");
  const blocks = [["mission", Target], ["how", Compass]] as const;
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} sub={t("body")} />
      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          {blocks.map(([k, Icon]) => {
            const [title, body] = t.raw(k) as string[];
            return (
              <Reveal key={k}>
                <TiltCard className="rounded-3xl"><div className="h-full rounded-3xl border border-border bg-surface p-8"><Icon className="size-8 text-primary" aria-hidden /><h2 className="mt-4 font-display text-2xl font-extrabold">{title}</h2><p className="mt-3 text-muted-foreground">{body}</p></div></TiltCard>
              </Reveal>
            );
          })}
        </div>
        <Stagger className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {(t.raw("values") as string[]).map((v, i) => (
            <StaggerItem key={v}>
              <div className="rounded-2xl bg-gradient-to-br from-navy-900 to-ala p-6 text-white">
                <span className="font-display text-sm font-extrabold text-sky">0{i + 1}</span>
                <p className="mt-2 font-display text-xl font-bold">{v}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
