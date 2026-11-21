import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { InspectionOutcome } from "@/components/admin/controls";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export default async function Inspections() {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const d = db();
  const list = [...d.inspections].sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor));
  return (
    <div>
      <PageTitle title={t("inspections")} />
      <Panel title={t("inspections")}>
        <DataTable
          head={["Company", "Date", "Outcome", ""]}
          rows={list.map((i) => [
            d.companies.find((c) => c.id === i.companyId)?.displayName,
            formatDate(i.scheduledFor, locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }),
            i.outcome ? <Badge key="o" tone={i.outcome === "passed" ? "success" : "danger"}>{i.outcome}</Badge> : <Badge key="o" tone="warning">scheduled</Badge>,
            i.outcome ? null : <InspectionOutcome key="b" id={i.id} />,
          ])}
        />
      </Panel>
    </div>
  );
}
