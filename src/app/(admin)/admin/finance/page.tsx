import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { Badge } from "@/components/ui/primitives";
import { countryName, formatDate, formatMoney } from "@/lib/utils";

export default async function FinanceAdmin() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const name = (id: string) => d.companies.find((c) => c.id === id)?.displayName.replace(/^Demo \w+ · /, "") ?? id;
  return (
    <div className="space-y-6">
      <PageTitle title={t("admin.finance")} sub={t("dealRoom.disclaimer")} />
      <Panel title={t("dashboard.mandate")}>
        <DataTable
          head={["Financier", "Range (USD)", t("audience.financiers.instruments"), t("common.category"), t("common.country"), "Min level"]}
          rows={d.mandates.map((m) => [
            name(m.financierCompanyId),
            `${formatMoney(m.minAmountUsd, "USD", locale)} – ${formatMoney(m.maxAmountUsd, "USD", locale)}`,
            <span key="i" className="text-xs">{m.instruments.map((i) => t(`instruments.${i}`)).join(", ")}</span>,
            m.sectors.length ? m.sectors.join(", ") : "all",
            m.countries.length ? m.countries.join(", ") : "all",
            <Badge key="l" tone="primary">L{m.minVerificationLevel}{m.requiresAtaCertificate ? " + ATA" : ""}</Badge>,
          ])}
        />
      </Panel>
      <Panel title="Deal-pack activity">
        <DataTable
          head={[t("common.date"), "Requester", t("audience.financiers.instruments"), "USD", t("common.country"), "Routed to", "Offers"]}
          rows={d.financeRequests.map((r) => [
            formatDate(r.createdAt, locale), name(r.requesterCompanyId), t(`instruments.${r.instrument}`), formatMoney(r.amountUsd, "USD", locale), countryName(r.country, locale),
            <span key="to" className="text-xs">{r.recipientFinancierIds.map(name).join(", ") || "no match"}</span>,
            d.financeOffers.filter((o) => o.requestId === r.id).length,
          ])}
          empty={<p className="text-sm text-muted-foreground">{t("common.empty")}</p>}
        />
      </Panel>
    </div>
  );
}
