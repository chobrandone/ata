import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowRight, Banknote, BookOpenCheck, Building2, CalendarDays, Flag, Gem, Globe2, GraduationCap, Handshake, Landmark,
  Lock, ShoppingBag, Store, Truck, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { Counter, Magnetic, Marquee, Reveal, Stagger, StaggerItem, TiltCard, WordReveal } from "@/components/motion";
import { TradeGlobe } from "@/components/brand/globe";
import { CategoryArt } from "@/components/brand/category-art";
import { LevelProgression } from "@/components/brand/level-progression";
import { Section, SectionHeading } from "@/components/sections/common";
import { SupplierCardView } from "@/components/market/cards";
import { HowItWorksTimeline } from "@/components/home/how-it-works";
import { NewsletterForm } from "@/components/home/newsletter";
import { getViewer } from "@/lib/auth/session";
import { searchSuppliers } from "@/lib/data/queries";
import { db } from "@/lib/data/store";
import { formatDate } from "@/lib/utils";

export default async function HomePage() {
  const t = await getTranslations();
  const locale = await getLocale();
  const viewer = await getViewer();
  const d = db();
  const featured = searchSuppliers(viewer).slice(0, 3);
  const nextCohort = d.cohorts.filter((c) => c.startsOn > new Date().toISOString()).sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0];
  const events = [...d.events].sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 3);
  const articles = [...d.articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 2);
  const fr = locale === "fr";

  const audiences = [
    { key: "buyers", href: "/for-buyers", Icon: ShoppingBag },
    { key: "suppliers", href: "/for-suppliers", Icon: Store },
    { key: "financiers", href: "/for-financiers", Icon: Landmark },
    { key: "logistics", href: "/for-logistics", Icon: Truck },
  ] as const;
  const pillars = [
    { key: "academy", href: "/academy", Icon: GraduationCap },
    { key: "marketplace", href: "/marketplace", Icon: Building2 },
    { key: "services", href: "/trade-services", Icon: Truck },
    { key: "dealroom", href: "/deal-room", Icon: Handshake },
  ] as const;

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="hero-surface mesh-navy relative isolate overflow-hidden text-white">
        <div aria-hidden className="pattern-dots absolute inset-0 opacity-40" />
        <div aria-hidden className="glow animate-aurora absolute -left-48 -top-10 -z-10 size-[760px] [--glow:rgb(5_74_145/0.55)]" />
        <div aria-hidden className="glow animate-aurora absolute -bottom-32 -right-40 -z-10 size-[620px] [--glow:rgb(36_153_96/0.22)] [animation-delay:-6s]" />
        <div className="container-x relative grid min-h-[100svh] grid-cols-1 items-center gap-6 pb-16 pt-32 lg:grid-cols-[1.05fr_1fr] lg:pt-36 [&>*]:min-w-0">
          <div>
            <Badge tone="onDark" className="whitespace-normal px-3 py-1 text-[10px] uppercase tracking-[0.12em] sm:text-[11px] sm:tracking-[0.14em]">
              <span className="relative mr-1 inline-flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-trade-green" /><span className="relative size-2 rounded-full bg-trade-green" /></span>
              {t("hero.eyebrow")}
            </Badge>
            <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl">
              <WordReveal text={t("hero.headline")} wordClassName="text-gradient" />
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{t("hero.sub")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Magnetic>
                <Button asChild size="lg" variant="gold">
                  <Link href="/marketplace">{t("hero.ctaPrimary")} <ArrowRight aria-hidden /></Link>
                </Button>
              </Magnetic>
              <Button asChild size="lg" variant="glass">
                <Link href="/membership">{t("hero.ctaSecondary")}</Link>
              </Button>
            </div>
            <dl className="mt-12 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 border-t border-white/10 pt-8 sm:grid-cols-4">
              {([[4, "levels"], [4, "pillars"], [2, "languages"], [8, "modules"]] as const).map(([n, k]) => (
                <div key={k}>
                  <dt className="sr-only">{t(`hero.counters.${k}`)}</dt>
                  <dd className="font-display text-4xl font-extrabold text-white"><Counter to={n} /></dd>
                  <dd aria-hidden className="mt-1 text-xs leading-snug text-white/60">{t(`hero.counters.${k}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-[560px]">
            <div aria-hidden className="glow absolute -inset-[5%] [--glow:rgb(118_186_249/0.22)]" />
            <TradeGlobe label={t("hero.globeLabel")} className="relative" />
            <p className="mt-2 text-center text-xs text-white/50">{t("hero.routesCaption")}</p>
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-navy-950/60 py-4">
          <Marquee duration={50}>
            {d.categories.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/80">
                <span className="size-1.5 rounded-full bg-gold" aria-hidden /> {(t.raw(`categories.${c.id}`) as string[])[0]}
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* ───────── Audiences ───────── */}
      <Section>
        <SectionHeading eyebrow={t("home.audiences.eyebrow")} title={t("home.audiences.title")} />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map(({ key, href, Icon }) => {
            const [title, body] = t.raw(`home.audiences.${key}`) as string[];
            return (
              <StaggerItem key={key}>
                <TiltCard className="rounded-2xl">
                  <Link href={href} className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
                    <span className="inline-flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-ala to-navy-800 text-white shadow-soft"><Icon className="size-5" aria-hidden /></span>
                    <h3 className="mt-5 font-display text-xl font-bold">{title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{body}</p>
                    <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary">{t("common.learnMore")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Section>

      {/* ───────── Pillars ───────── */}
      <Section tone="surface" className="overflow-hidden">
        <div aria-hidden className="pattern-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
        <SectionHeading eyebrow={t("home.pillars.eyebrow")} title={t("home.pillars.title")} sub={t("home.pillars.sub")} />
        <Stagger className="grid gap-4 md:grid-cols-2">
          {pillars.map(({ key, href, Icon }, i) => {
            const [title, body] = t.raw(`home.pillars.${key}`) as string[];
            return (
              <StaggerItem key={key}>
                <TiltCard className="rounded-3xl">
                  <Link href={href} className="relative flex h-full gap-5 overflow-hidden rounded-3xl border border-border bg-background p-7">
                    <span className="font-display text-6xl font-extrabold leading-none text-primary/15">0{i + 1}</span>
                    <div>
                      <Icon className="size-6 text-primary" aria-hidden />
                      <h3 className="mt-3 font-display text-2xl font-bold">{title}</h3>
                      <p className="mt-2 text-muted-foreground">{body}</p>
                    </div>
                  </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Section>

      {/* ───────── Categories ───────── */}
      <Section id="categories">
        <SectionHeading
          eyebrow={t("home.categories.eyebrow")}
          title={t("home.categories.title")}
          sub={t("home.categories.sub")}
          action={<Button asChild variant="outline"><Link href="/marketplace">{t("common.viewAll")} <ArrowRight aria-hidden /></Link></Button>}
        />
        <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {d.categories.map((c) => {
            const [name, sub] = t.raw(`categories.${c.id}`) as string[];
            return (
              <StaggerItem key={c.id}>
                <Link href={`/marketplace?category=${c.id}`} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl">
                  <CategoryArt id={c.id} className="transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="font-display text-lg font-bold">{name}</p>
                    <p className="text-xs text-white/75">{sub} · HS {c.hsChapter}</p>
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Section>

      {/* ───────── Featured suppliers ───────── */}
      <Section tone="surface">
        <SectionHeading
          eyebrow={t("home.suppliers.eyebrow")}
          title={t("home.suppliers.title")}
          sub={t("home.suppliers.sub")}
          action={<Button asChild variant="outline"><Link href="/suppliers">{t("nav.items.directory.0")} <ArrowRight aria-hidden /></Link></Button>}
        />
        <Stagger className="grid gap-5 md:grid-cols-3">
          {featured.map((s) => (
            <StaggerItem key={s.id}><SupplierCardView s={s} /></StaggerItem>
          ))}
        </Stagger>
        {!viewer?.canTrade ? (
          <Reveal className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-6 sm:flex-row sm:items-center">
            <p className="flex items-start gap-3 text-sm"><Lock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /><span><strong className="font-semibold">{t("home.suppliers.lockedNote")}</strong> {t("gate.lockedHelp")}</span></p>
            <Button asChild><Link href="/membership">{t("home.suppliers.cta")}</Link></Button>
          </Reveal>
        ) : null}
      </Section>

      {/* ───────── How it works ───────── */}
      <Section>
        <SectionHeading align="center" eyebrow={t("home.how.eyebrow")} title={t("home.how.title")} sub={t("home.how.sub")} />
        <HowItWorksTimeline steps={t.raw("home.how.steps") as [string, string][]} />
        <Reveal className="mt-20">
          <Card className="p-6 sm:p-10">
            <p className="eyebrow">{t("verificationPage.eyebrow")}</p>
            <h3 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{t("levels.title")}</h3>
            <p className="mt-2 max-w-2xl text-muted-foreground">{t("levels.sub")}</p>
            <LevelProgression className="mt-10" levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} />
          </Card>
        </Reveal>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Magnetic><Button asChild size="lg"><Link href="/signup">{t("home.how.cta")} <ArrowRight aria-hidden /></Link></Button></Magnetic>
          <Button asChild size="lg" variant="outline"><Link href="/verification">{t("home.how.levelsLink")}</Link></Button>
        </div>
      </Section>

      {/* ───────── Academy ───────── */}
      <Section tone="navy" className="overflow-hidden">
        <div aria-hidden className="pattern-dots absolute inset-0 opacity-50" />
        <div className="grid items-start gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <SectionHeading onDark eyebrow={t("home.academy.eyebrow")} title={t("home.academy.title")} sub={t("home.academy.sub")} className="mb-8" />
            <Stagger className="grid gap-2 sm:grid-cols-2">
              {(["readiness", "fda", "labelling", "phytosanitary", "origin", "pricing"] as const).map((m) => (
                <StaggerItem key={m}>
                  <p className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/85">
                    <BookOpenCheck className="size-4 shrink-0 text-sky" aria-hidden /> {t(`academy.modules.${m}`)}
                  </p>
                </StaggerItem>
              ))}
            </Stagger>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="onDark"><Link href="/academy#curriculum">{t("home.academy.explore")}</Link></Button>
            </div>
          </div>
          {nextCohort ? (
            <Reveal delay={0.1}>
              <TiltCard className="rounded-3xl">
                <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/12 to-white/[0.03] p-8">
                  <div aria-hidden className="glow absolute -right-16 -top-16 size-56 [--glow:rgb(232_163_61/0.3)]" />
                  <Badge tone="gold">{t("home.academy.nextCohort")}</Badge>
                  <h3 className="mt-4 font-display text-2xl font-extrabold text-white">{nextCohort.name}</h3>
                  <p className="mt-2 text-white/70">{nextCohort.format}</p>
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-white/10 py-5 text-sm">
                    <div><dt className="text-white/55">{t("common.date")}</dt><dd className="mt-1 font-semibold text-white">{t("home.academy.starts", { date: formatDate(nextCohort.startsOn, locale) })}</dd></div>
                    <div><dt className="text-white/55">{t("academy.seats")}</dt><dd className="mt-1 font-semibold text-white">{t("home.academy.seatsLeft", { count: nextCohort.seats - nextCohort.seatsTaken })}</dd></div>
                    <div className="col-span-2"><dt className="text-white/55">{t("academy.fee")}</dt><dd className="mt-1 font-semibold text-white">{t("common.priceTbc")}</dd></div>
                  </dl>
                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={t("academy.seats")} aria-valuenow={nextCohort.seatsTaken} aria-valuemax={nextCohort.seats}>
                    <div className="h-full rounded-full bg-gradient-to-r from-sky to-gold" style={{ width: `${(nextCohort.seatsTaken / nextCohort.seats) * 100}%` }} />
                  </div>
                  <Button asChild variant="gold" className="mt-6 w-full"><Link href="/academy#cohorts">{t("home.academy.register")}</Link></Button>
                </div>
              </TiltCard>
            </Reveal>
          ) : null}
        </div>
      </Section>

      {/* ───────── Market access ───────── */}
      <Section>
        <SectionHeading
          eyebrow={t("home.market.eyebrow")}
          title={t("home.market.title")}
          sub={t("home.market.sub")}
          action={<Button asChild variant="outline"><Link href="/resources">{t("common.viewAll")} <ArrowRight aria-hidden /></Link></Button>}
        />
        <Stagger className="grid gap-4 md:grid-cols-3">
          {([["agoa", Flag, "/resources#agoa"], ["afcfta", Globe2, "/resources#afcfta"], ["tools", Wrench, "/resources#tools"]] as const).map(([k, Icon, href]) => {
            const [title, body] = t.raw(`home.market.${k}`) as string[];
            return (
              <StaggerItem key={k}>
                <TiltCard className="rounded-2xl">
                  <Link href={href} className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
                    <Icon className="size-7 text-primary" aria-hidden />
                    <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{body}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{t("resources.readMore")} <ArrowRight className="size-4" aria-hidden /></span>
                  </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Section>

      {/* ───────── Deal Room ───────── */}
      <Section tone="surface">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={t("home.dealroom.eyebrow")} title={t("home.dealroom.title")} sub={t("home.dealroom.sub")} className="mb-8" />
            <Button asChild><Link href="/deal-room">{t("home.dealroom.cta")} <ArrowRight aria-hidden /></Link></Button>
          </div>
          <Stagger className="grid gap-3">
            {(t.raw("home.dealroom.items") as [string, string][]).map(([title, body], i) => {
              const Icon = [Banknote, Gem, Handshake][i];
              return (
                <StaggerItem key={title}>
                  <div className="flex gap-4 rounded-2xl border border-border bg-background p-5 transition-colors hover:border-primary/30">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-warning-foreground"><Icon className="size-5" aria-hidden /></span>
                    <div><h3 className="font-display font-bold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{body}</p></div>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </Section>

      {/* ───────── News & events ───────── */}
      <Section>
        <SectionHeading eyebrow={t("home.news.eyebrow")} title={t("home.news.title")} action={<Button asChild variant="outline"><Link href="/resources#news">{t("common.viewAll")}</Link></Button>} />
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Stagger className="grid gap-5 sm:grid-cols-2">
            {articles.map((a) => (
              <StaggerItem key={a.id}>
                <TiltCard className="rounded-2xl">
                  <article className="relative flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
                    <Badge tone="primary" className="w-fit uppercase">{a.kind}</Badge>
                    <h3 className="mt-4 font-display text-lg font-bold leading-snug">
                      <Link href={`/resources/${a.slug}`} className="after:absolute after:inset-0 after:content-[''] hover:text-primary">{fr ? a.titleFr : a.titleEn}</Link>
                    </h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{fr ? a.summaryFr : a.summaryEn}</p>
                    <p className="mt-4 text-xs text-muted-foreground">ATA trade desk · {formatDate(a.publishedAt, locale)}</p>
                  </article>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal>
            <Card className="h-full p-6">
              <p className="eyebrow">{t("home.news.upcoming")}</p>
              <ul className="mt-4 divide-y divide-border">
                {events.map((e) => (
                  <li key={e.id} className="flex gap-4 py-4">
                    <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <span className="font-display text-lg font-extrabold leading-none">{formatDate(e.startsAt, locale, { day: "2-digit" })}</span>
                      <span className="text-[10px] font-bold uppercase">{formatDate(e.startsAt, locale, { month: "short" })}</span>
                    </div>
                    <div>
                      <Badge tone={e.kind === "webinar" ? "success" : e.kind === "cohort" ? "warning" : "neutral"} className="uppercase">{e.kind}</Badge>
                      <p className="mt-1.5 font-semibold leading-snug">{fr ? e.titleFr : e.titleEn}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="size-3.5" aria-hidden /> {e.location}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>
      </Section>

      {/* ───────── Partners ───────── */}
      <section className="border-y border-border bg-surface py-14">
        <div className="container-x">
          <p className="eyebrow text-center">{t("home.partners.eyebrow")}</p>
          <h2 className="mt-2 text-center font-display text-2xl font-extrabold">{t("home.partners.title")}</h2>
        </div>
        <Marquee className="mt-8" duration={45} reverse>
          {(t.raw("home.partners.items") as string[]).map((p) => (
            <span key={p} className="inline-flex items-center gap-3 whitespace-nowrap rounded-2xl border border-border bg-background px-6 py-4 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
              <span aria-hidden className="size-2 rotate-45 bg-primary/40" /> {p}
            </span>
          ))}
        </Marquee>
        <p className="container-x mt-6 text-center text-xs text-muted-foreground">{t("home.partners.note")}</p>
      </section>

      {/* ───────── Trade brief ───────── */}
      <Section tone="navy" className="overflow-hidden">
        <div aria-hidden className="glow animate-aurora absolute -right-32 -top-40 size-[560px] [--glow:rgb(232_163_61/0.16)]" />
        <div className="relative flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="eyebrow">{t("home.brief.eyebrow")}</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">{t("home.brief.title")}</h2>
            <p className="mt-3 text-white/70">{t("home.brief.sub")}</p>
          </div>
          <NewsletterForm />
        </div>
      </Section>
    </>
  );
}
