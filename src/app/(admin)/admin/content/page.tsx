import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { ContentForms } from "@/components/admin/controls";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export default async function Content() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  return (
    <div className="space-y-6">
      <PageTitle title={t("admin.content")} />
      <ContentForms />
      <Panel title={t("resources.news")}>
        <DataTable head={["Title", "Kind", t("common.date")]} rows={d.articles.map((a) => [a.titleEn, <Badge key="k">{a.kind}</Badge>, formatDate(a.publishedAt, locale)])} />
      </Panel>
      <Panel title={t("resources.events")}>
        <DataTable head={["Title", "Kind", t("common.date"), "Location"]} rows={d.events.map((e) => [e.titleEn, <Badge key="k">{e.kind}</Badge>, formatDate(e.startsAt, locale), e.location])} />
      </Panel>
      <Panel title={t("academy.cohorts")}>
        <DataTable head={["Cohort", "Dates", t("academy.seats")]} rows={d.cohorts.map((c) => [c.name, `${formatDate(c.startsOn, locale)} – ${formatDate(c.endsOn, locale)}`, `${c.seatsTaken}/${c.seats}`])} />
      </Panel>
      <Panel title={t("nav.items.categories.0")}>
        <div className="flex flex-wrap gap-2">{d.categories.map((c) => <Badge key={c.id} tone="primary">{(t.raw(`categories.${c.id}`) as string[])[0]} · HS {c.hsChapter}</Badge>)}</div>
      </Panel>
    </div>
  );
}
