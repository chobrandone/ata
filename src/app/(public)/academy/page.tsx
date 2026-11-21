import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Award, BookOpenCheck, CalendarDays, GraduationCap, Users } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/sections/common";
import { Reveal, Stagger, StaggerItem, TiltCard } from "@/components/motion";
import { Badge, Card, Progress } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { EnrolButton } from "@/components/academy/enrol-button";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("academy");
  return { title: t("eyebrow"), description: t("sub") };
}

export default async function Academy() {
  const t = await getTranslations();
  const locale = await getLocale();
  const viewer = await getViewer();
  const d = db();
  const upcoming = d.cohorts.filter((c) => c.startsOn > new Date().toISOString().slice(0, 10));
  const graduates = d.enrolments.filter((e) => e.certificateSerial).map((e) => ({ e, user: d.users.find((u) => u.id === e.userId) })).map(({ e, user }) => ({ serial: e.certificateSerial!, company: d.companies.find((c) => c.id === user?.companyId) }));
  const modules = [...d.modules].sort((a, b) => a.sort - b.sort);

  return (
    <>
      <PageHero eyebrow={t("academy.eyebrow")} title={t("academy.title")} sub={t("academy.sub")}>
        <Button asChild size="lg" variant="gold"><Link href="#cohorts">{t("home.academy.register")}</Link></Button>
        <Button asChild size="lg" variant="glass"><Link href="#curriculum">{t("home.academy.explore")}</Link></Button>
      </PageHero>

      <Section id="about">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <SectionHeading eyebrow={t("nav.items.aboutAta.0")} title={(t.raw("academy.about") as string[])[0]} sub={(t.raw("academy.about") as string[])[1]} className="mb-0" />
          <Reveal>
            <ol className="grid gap-3 sm:grid-cols-5">
              {(t.raw("academy.steps") as string[]).map((s, i) => (
                <li key={s} className="relative rounded-2xl border border-border bg-surface p-4 text-center">
                  <span className="mx-auto inline-flex size-9 items-center justify-center rounded-full bg-primary font-display text-sm font-extrabold text-primary-foreground">{i + 1}</span>
                  <p className="mt-2 text-sm font-semibold leading-snug">{s}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </Section>

      <Section tone="surface" id="curriculum">
        <SectionHeading eyebrow={t("academy.curriculum")} title={t("home.academy.title")} />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => (
            <StaggerItem key={m.id}>
              <TiltCard className="rounded-2xl">
                <div className="flex h-full flex-col rounded-2xl border border-border bg-background p-5">
                  <span className="font-display text-xs font-extrabold uppercase tracking-widest text-primary">Module {m.sort}</span>
                  <BookOpenCheck className="mt-4 size-6 text-primary" aria-hidden />
                  <h3 className="mt-3 font-display text-lg font-bold leading-snug">{t(`academy.modules.${m.key}`)}</h3>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      <Section id="cohorts">
        <SectionHeading eyebrow={t("academy.cohorts")} title={t("home.academy.nextCohort")} />
        <div className="grid gap-5 md:grid-cols-2">
          {upcoming.map((c) => {
            const enrolled = viewer ? d.enrolments.some((e) => e.cohortId === c.id && e.userId === viewer.user.id) : false;
            return (
              <Reveal key={c.id}>
                <Card className="p-6">
                  <Badge tone="warning">{t("home.academy.nextCohort")}</Badge>
                  <h3 className="mt-3 font-display text-2xl font-extrabold">{c.name}</h3>
                  <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                    <div><dt className="flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-4" aria-hidden />{t("common.date")}</dt><dd className="mt-1 font-semibold">{formatDate(c.startsOn, locale)} – {formatDate(c.endsOn, locale)}</dd></div>
                    <div><dt className="flex items-center gap-1.5 text-muted-foreground"><GraduationCap className="size-4" aria-hidden />{t("academy.format")}</dt><dd className="mt-1 font-semibold">{c.format}</dd></div>
                    <div><dt className="flex items-center gap-1.5 text-muted-foreground"><Users className="size-4" aria-hidden />{t("academy.seats")}</dt><dd className="mt-1 font-semibold">{t("home.academy.seatsLeft", { count: c.seats - c.seatsTaken })}</dd></div>
                    <div><dt className="text-muted-foreground">{t("academy.fee")}</dt><dd className="mt-1 font-semibold">{t("common.priceTbc")}</dd></div>
                  </dl>
                  <Progress value={(c.seatsTaken / c.seats) * 100} className="mt-5" label={t("academy.seats")} />
                  <div className="mt-6"><EnrolButton cohortId={c.id} enrolled={enrolled} signedIn={Boolean(viewer)} /></div>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </Section>

      <Section tone="surface" id="certified">
        <SectionHeading eyebrow={t("academy.certified")} title={t("academy.certified")} sub={t("academy.certifiedSub")} />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {graduates.map((g) => (
            <StaggerItem key={g.serial}>
              <div className="flex items-center gap-4 rounded-2xl border border-border bg-background p-5">
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-gold text-navy-900"><Award className="size-6" aria-hidden /></span>
                <div>
                  <p className="font-semibold">{viewer?.canTrade || viewer?.isStaff ? g.company?.displayName : t("gate.locked")}</p>
                  <p className="font-mono text-xs text-muted-foreground">{g.serial}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
