import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { ReportControls } from "@/components/admin/controls";
import { Badge } from "@/components/ui/primitives";
import { relativeTime } from "@/lib/utils";

export default async function Reports() {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const d = db();
  return (
    <div>
      <PageTitle title={t("reports")} />
      <Panel title={t("reports")}>
        <DataTable
          head={["Reason", "Subject", "Thread", "When", "Status", ""]}
          rows={d.reports.map((r) => [
            r.reason,
            d.companies.find((c) => c.id === r.subjectCompanyId)?.displayName ?? "—",
            r.threadId ? <Link key="t" href={`/admin/oversight/${r.threadId}`} className="font-semibold text-primary hover:underline">{t("view")}</Link> : "—",
            relativeTime(r.createdAt, locale),
            <Badge key="s" tone={r.status === "closed" ? "success" : r.status === "open" ? "danger" : "warning"}>{r.status}</Badge>,
            <ReportControls key="c" id={r.id} status={r.status} />,
          ])}
        />
      </Panel>
    </div>
  );
}
