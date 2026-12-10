import { getLocale, getTranslations } from "next-intl/server";
import { FileText, FileClock } from "lucide-react";
import { db } from "@/lib/data/store";
import { missingUpTo } from "@/lib/domain/verification";
import type { VerificationLevel } from "@/lib/domain/types";
import { PageTitle, Panel } from "@/components/dashboard/bits";
import { ApproveButtons, DocReview, ExpiryCheckButton, ScheduleInspection } from "@/components/admin/controls";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { EmptyState } from "@/components/sections/common";
import { Badge } from "@/components/ui/primitives";
import { Reveal } from "@/components/motion";
import { countryName, formatDate } from "@/lib/utils";

export default async function Queue() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const open = d.verificationRequests.filter((r) => r.status === "submitted" || r.status === "in_review");
  const kinds = t.raw("onboarding.docKinds") as Record<string, string>;
  return (
    <div>
      <PageTitle title={t("admin.queue")} sub={`${open.length} open`} action={<ExpiryCheckButton />} />
      {open.length ? (
        <div className="space-y-5">
          {open.map((r, i) => {
            const c = d.companies.find((x) => x.id === r.companyId)!;
            const m = [...d.memberships].reverse().find((x) => x.companyId === c.id);
            const target = Math.max(2, r.targetLevel) as VerificationLevel;
            const missing = missingUpTo(target, c, d);
            const docs = d.documents.filter((x) => x.companyId === c.id);
            return (
              <Reveal key={r.id} delay={i * 0.05}>
                <Panel title={c.displayName} action={<div className="flex gap-2"><Badge tone="warning">{r.status}</Badge><VerificationBadge level={c.verificationLevel} /></div>}>
                  <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-muted-foreground">{t("common.country")}</dt><dd className="font-semibold">{countryName(c.country, locale)}</dd></div>
                      <div><dt className="text-muted-foreground">Roles</dt><dd className="font-semibold">{c.roles.map((x) => t(`roles.${x}`)).join(", ")}</dd></div>
                      <div><dt className="text-muted-foreground">Target</dt><dd className="font-semibold">L{r.targetLevel}</dd></div>
                      <div><dt className="text-muted-foreground">Plan</dt><dd className="font-semibold">{m?.planId ?? "—"} <Badge tone={m?.paid ? "success" : "danger"}>{m?.paid ? "paid" : "unpaid"}</Badge></dd></div>
                      <div><dt className="text-muted-foreground">{t("common.date")}</dt><dd className="font-semibold">{formatDate(r.createdAt, locale)}</dd></div>
                      {r.notes ? <div className="col-span-2"><dt className="text-muted-foreground">Notes</dt><dd>{r.notes}</dd></div> : null}
                    </dl>
                    <div>
                      <p className="mb-2 text-sm font-semibold">{t("dashboard.documents")}</p>
                      <ul className="space-y-2">
                        {docs.map((x) => (
                          <li key={x.id} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger"><FileText className="size-5" aria-hidden /></span>
                            <span className="min-w-0 flex-1"><span className="block font-semibold">{kinds[x.kind]}</span><span className="block truncate text-xs text-muted-foreground">{x.fileName}{x.expiresAt ? ` · ${formatDate(x.expiresAt, locale)}` : ""}</span></span>
                            <Badge tone={x.status === "accepted" ? "success" : x.status === "pending" ? "warning" : "danger"}>{x.status}</Badge>
                            {x.status === "pending" ? <DocReview docId={x.id} /> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <ScheduleInspection companyId={c.id} />
                    <ApproveButtons companyId={c.id} paid={Boolean(m?.paid)} missing={missing} target={target} />
                  </div>
                </Panel>
              </Reveal>
            );
          })}
        </div>
      ) : <EmptyState icon={<FileClock />} title={t("common.empty")} />}
    </div>
  );
}
