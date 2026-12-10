import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Award, BookOpen, CalendarDays, Download, GraduationCap } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { ModuleButton } from "@/components/dashboard/forms";
import { EmptyState } from "@/components/sections/common";
import { Progress } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "ATA Academy" };

export default async function TraineeSpace() {
  const v = await getViewer();
  if (!v) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const e = d.enrolments.find((x) => x.userId === v.user.id);
  if (!e) {
    return (
      <div>
        <PageTitle title={t("academy.eyebrow")} />
        <EmptyState icon={<GraduationCap />} title={t("home.academy.register")} action={<Button asChild><Link href="/academy#cohorts">{t("academy.cohorts")}</Link></Button>} />
      </div>
    );
  }
  const cohort = d.cohorts.find((c) => c.id === e.cohortId)!;
  const modules = [...d.modules].sort((a, b) => a.sort - b.sort);
  const pct = (e.completedModules.length / modules.length) * 100;
  const upcoming = modules.filter((m) => m.liveSessionAt > new Date().toISOString()).slice(0, 4);
  return (
    <div>
      <PageTitle title={t("academy.eyebrow")} sub={`${cohort.name} · ${formatDate(cohort.startsOn, locale)} – ${formatDate(cohort.endsOn, locale)}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t("dashboard.progress")} value={`${Math.round(pct)}%`} icon={<BookOpen />} />
        <Stat label="Modules" value={`${e.completedModules.length}/${modules.length}`} icon={<GraduationCap />} tone="success" />
        <Stat label={t("academy.certified")} value={e.certificateSerial ? "✓" : "—"} hint={e.certificateSerial} icon={<Award />} tone="gold" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr] [&>*]:min-w-0">
        <Panel title={t("academy.curriculum")}>
          <Progress value={pct} label={t("dashboard.progress")} className="mb-5" />
          <ol className="divide-y divide-border">
            {modules.map((m) => (
              <li key={m.id} className="flex items-center gap-4 py-3">
                <span className="font-display text-sm font-extrabold text-primary">{String(m.sort).padStart(2, "0")}</span>
                <span className="flex-1 font-medium">{t(`academy.modules.${m.key}`)}</span>
                <ModuleButton enrolmentId={e.id} moduleId={m.id} done={e.completedModules.includes(m.id)} label={t(`academy.modules.${m.key}`)} />
              </li>
            ))}
          </ol>
        </Panel>
        <div className="space-y-6">
          <Panel title="Live sessions" action={<CalendarDays className="size-4 text-primary" aria-hidden />}>
            <ul className="space-y-3 text-sm">
              {upcoming.length ? upcoming.map((m) => (
                <li key={m.id} className="flex gap-3"><span className="inline-flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary"><span className="text-sm font-extrabold leading-none">{formatDate(m.liveSessionAt, locale, { day: "2-digit" })}</span><span className="text-[9px] font-bold uppercase">{formatDate(m.liveSessionAt, locale, { month: "short" })}</span></span><span><span className="block font-semibold">{t(`academy.modules.${m.key}`)}</span><span className="text-xs text-muted-foreground">{formatDate(m.liveSessionAt, locale, { hour: "2-digit", minute: "2-digit" })} · Douala & online</span></span></li>
              )) : <li className="text-muted-foreground">{t("common.empty")}</li>}
            </ul>
          </Panel>
          <Panel title={t("academy.certified")}>
            {e.certificateSerial ? (
              <div className="rounded-2xl bg-gradient-to-br from-navy-900 to-ala p-5 text-white">
                <Award className="size-8 text-gold" aria-hidden />
                <p className="mt-3 font-display text-lg font-bold">ATA Export Readiness Certificate</p>
                <p className="font-mono text-sm text-white/70">{e.certificateSerial}</p>
                <Button asChild variant="onDark" size="sm" className="mt-4"><a href={`/api/certificates/${e.certificateSerial}`} download><Download aria-hidden /> PDF</a></Button>
              </div>
            ) : <p className="text-sm text-muted-foreground" data-testid="assessment-status">{pct >= 100 ? t("verify.awaiting") : <>{t("academy.steps.4")} · {Math.round(pct)}%</>}</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}
