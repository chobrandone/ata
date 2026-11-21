import { getLocale, getTranslations } from "next-intl/server";
import { Activity, BadgeCheck, Clock, FileClock, GraduationCap, Handshake, Inbox, MessageSquare, Users, Wallet } from "lucide-react";
import { db } from "@/lib/data/store";
import { PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { ResetDemoButton } from "@/components/admin/controls";
import { relativeTime } from "@/lib/utils";

export default async function AdminHome() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const approved = d.companies.filter((c) => c.state === "active");
  const byType = (["supplier", "local_buyer", "international_buyer", "financier", "service_provider", "trainee"] as const).map((r) => [r, approved.filter((c) => c.roles.includes(r)).length] as const);
  const max = Math.max(...byType.map(([, n]) => n), 1);
  const paying = d.memberships.filter((m) => m.paid).length;
  const decided = d.verificationRequests.filter((r) => r.decidedAt);
  const turnaround = decided.length ? Math.round(decided.reduce((s, r) => s + (new Date(r.decidedAt!).getTime() - new Date(r.createdAt).getTime()), 0) / decided.length / 864e5 * 10) / 10 : null;
  const academyDone = d.enrolments.length ? Math.round((d.enrolments.filter((e) => e.certificateSerial).length / d.enrolments.length) * 100) : 0;
  const qpr = d.rfqs.length ? (d.quotes.length / d.rfqs.length).toFixed(1) : "0";

  return (
    <div>
      <PageTitle title={t("admin.title")} sub={t("admin.kpis")} action={<ResetDemoButton />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("admin.kpi.applications")} value={d.verificationRequests.length} icon={<FileClock />} />
        <Stat label={t("admin.kpi.approved")} value={approved.length} icon={<BadgeCheck />} tone="success" />
        <Stat label={t("admin.kpi.paying")} value={paying} hint="test mode" icon={<Wallet />} tone="gold" />
        <Stat label={t("admin.kpi.rfqs")} value={d.rfqs.length} icon={<Inbox />} tone="warning" />
        <Stat label={t("admin.kpi.quotesPerRfq")} value={qpr} icon={<Activity />} />
        <Stat label={t("admin.kpi.messages")} value={d.messages.length} icon={<MessageSquare />} tone="success" />
        <Stat label={t("admin.kpi.deals")} value={d.dealRooms.length} icon={<Handshake />} tone="gold" />
        <Stat label={t("admin.kpi.turnaround")} value={turnaround === null ? "—" : `${turnaround} d`} icon={<Clock />} tone="warning" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <Panel title={`${t("admin.kpi.approved")} · type`} action={<Users className="size-4 text-primary" aria-hidden />}>
          <ul className="space-y-3" aria-label="Approved members by type">
            {byType.map(([r, n]) => (
              <li key={r} className="grid grid-cols-[150px_1fr_32px] items-center gap-3 text-sm">
                <span className="truncate">{t(`roles.${r}`)}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-gradient-to-r from-primary to-sky" style={{ width: `${(n / max) * 100}%` }} /></span>
                <span className="text-right font-semibold tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t("admin.kpi.academy")} action={<GraduationCap className="size-4 text-primary" aria-hidden />}>
          <div className="flex items-center gap-6">
            <svg viewBox="0 0 36 36" className="size-28 -rotate-90" role="img" aria-label={`${academyDone}%`}>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--success)" strokeWidth="3.5" strokeDasharray={`${academyDone} 100`} strokeLinecap="round" />
            </svg>
            <div>
              <p className="font-display text-4xl font-extrabold">{academyDone}%</p>
              <p className="text-sm text-muted-foreground">{d.enrolments.filter((e) => e.certificateSerial).length}/{d.enrolments.length} certified</p>
            </div>
          </div>
        </Panel>
      </div>
      <Panel title={t("admin.audit")} className="mt-6">
        <ul className="divide-y divide-border text-sm">
          {d.audit.slice(0, 8).map((a) => (
            <li key={a.id} className="flex flex-wrap gap-x-3 py-2"><code className="text-primary">{a.action}</code><span className="text-muted-foreground">{a.targetType}:{a.targetId}</span><span className="ml-auto text-xs text-muted-foreground">{d.users.find((u) => u.id === a.actorUserId)?.fullName} · {relativeTime(a.createdAt, locale)}</span></li>
          ))}
          {!d.audit.length ? <li className="py-2 text-muted-foreground">{t("common.empty")}</li> : null}
        </ul>
      </Panel>
    </div>
  );
}
