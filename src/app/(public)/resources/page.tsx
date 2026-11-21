import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { AlertTriangle, CalendarDays, ClipboardList, FileText, Tag, Video } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { Reveal, Stagger, StaggerItem, TiltCard } from "@/components/motion";
import { Badge, Card } from "@/components/ui/primitives";
import { IncotermsPicker } from "@/components/resources/incoterms";
import { db } from "@/lib/data/store";
import { countryName, flag, formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("resources");
  return { title: t("eyebrow"), description: t("sub") };
}

const tone = (s: string) =>
  s === "eligible" || s === "trading" ? "success" : s === "not_eligible" || s === "not_signed" ? "danger" : s === "under_review" ? "warning" : "primary";

export default async function Resources() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const fr = locale === "fr";
  const rules = [...d.marketAccess].sort((a, b) => a.countryName.localeCompare(b.countryName));
  const toolIcons = [ClipboardList, FileText, Tag, FileText];

  return (
    <>
      <PageHero eyebrow={t("resources.eyebrow")} title={t("resources.title")} sub={t("resources.sub")} />
      <Section id="agoa">
        <SectionHeading eyebrow="AGOA" title={t("resources.agoaTitle")} sub={t("resources.agoaSub")} />
        <Reveal>
          <Card className="overflow-hidden">
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">{t("resources.agoaTitle")}</caption>
                <thead className="bg-surface-2 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    {(["country", "agoa", "afcfta", "eu", "notes", "updated"] as const).map((k) => <th key={k} scope="col" className="px-5 py-3 font-semibold">{t(`resources.table.${k}`)}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rules.map((r) => (
                    <tr key={r.country} data-testid={`market-${r.country}`} className="transition-colors hover:bg-muted/50">
                      <th scope="row" className="px-5 py-4 font-semibold"><span aria-hidden>{flag(r.country)} </span>{countryName(r.country, locale)}</th>
                      <td className="px-5 py-4"><Badge tone={tone(r.agoa)}>{t(`resources.status.${r.agoa}`)}</Badge></td>
                      <td className="px-5 py-4"><Badge tone={tone(r.afcfta)}>{t(`resources.status.${r.afcfta}`)}</Badge></td>
                      <td className="px-5 py-4">{r.euScheme ?? "—"}</td>
                      <td className="max-w-xs px-5 py-4 text-muted-foreground">{r.notes}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">{formatDate(r.updatedAt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </Reveal>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {t("resources.disclaimer")}</p>
      </Section>

      <Section tone="surface" id="afcfta">
        <div className="grid gap-10 lg:grid-cols-2">
          <SectionHeading eyebrow={t("nav.items.afcfta.0")} title={t("resources.afcftaTitle")} sub={t("resources.afcftaSub")} className="mb-0" />
          <Reveal>
            <ul className="grid gap-3">
              {(t.raw("resources.afcftaPoints") as [string, string][]).map(([title, body], i) => (
                <li key={title} className="flex gap-4 rounded-2xl border border-border bg-background p-5">
                  <span className="font-display text-2xl font-extrabold text-primary/30">0{i + 1}</span>
                  <div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-muted-foreground">{body}</p></div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section id="tools">
        <SectionHeading eyebrow={t("resources.toolsTitle")} title={t("resources.toolsTitle")} />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(t.raw("resources.tools") as [string, string][]).map(([title, body], i) => {
            const Icon = toolIcons[i];
            return (
              <StaggerItem key={title}>
                <TiltCard className="rounded-2xl"><div className="h-full rounded-2xl border border-border bg-surface p-5"><Icon className="size-6 text-primary" aria-hidden /><h3 className="mt-3 font-display font-bold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{body}</p></div></TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
        <Reveal className="mt-10"><IncotermsPicker /></Reveal>
      </Section>

      <Section tone="surface" id="news">
        <SectionHeading eyebrow={t("resources.news")} title={t("home.news.title")} />
        <Stagger className="grid gap-5 md:grid-cols-3">
          {d.articles.map((a) => (
            <StaggerItem key={a.id}>
              <TiltCard className="rounded-2xl">
                <article className="relative h-full rounded-2xl border border-border bg-background p-6">
                  <Badge tone="primary" className="uppercase">{a.kind}</Badge>
                  <h3 className="mt-3 font-display text-lg font-bold"><Link href={`/resources/${a.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-primary">{fr ? a.titleFr : a.titleEn}</Link></h3>
                  <p className="mt-2 text-sm text-muted-foreground">{fr ? a.summaryFr : a.summaryEn}</p>
                  <p className="mt-4 text-xs text-muted-foreground">{formatDate(a.publishedAt, locale)}</p>
                </article>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="events">
        <div className="grid gap-10 lg:grid-cols-2">
          {(["event", "webinar"] as const).map((kind) => (
            <div key={kind} id={kind === "webinar" ? "webinars" : undefined}>
              <h2 className="font-display text-2xl font-extrabold">{t(kind === "event" ? "resources.events" : "resources.webinars")}</h2>
              <ul className="mt-5 space-y-3">
                {d.events.filter((e) => e.kind === kind || (kind === "event" && e.kind === "cohort")).map((e) => (
                  <li key={e.id} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4">
                    <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">{kind === "webinar" ? <Video className="size-5" aria-hidden /> : <CalendarDays className="size-5" aria-hidden />}</span>
                    <div><p className="font-semibold">{fr ? e.titleFr : e.titleEn}</p><p className="text-sm text-muted-foreground">{formatDate(e.startsAt, locale, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · {e.location}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
