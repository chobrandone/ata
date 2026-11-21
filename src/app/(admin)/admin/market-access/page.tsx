import { getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { PageTitle, Panel } from "@/components/dashboard/bits";
import { MarketAccessRow } from "@/components/admin/controls";

export default async function MarketAccessAdmin() {
  const t = await getTranslations();
  const rows = [...db().marketAccess].sort((a, b) => a.country.localeCompare(b.country));
  return (
    <div>
      <PageTitle title={t("admin.marketAccess")} sub={t("resources.disclaimer")} />
      <Panel title="AGOA · AfCFTA · EU">
        <div className="space-y-3">{rows.map((r) => <MarketAccessRow key={r.country} row={r} />)}</div>
      </Panel>
    </div>
  );
}
