import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function PaymentsAdmin() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  return (
    <div>
      <PageTitle title={t("admin.payments")} sub="Flutterwave / CinetPay (XAF, MTN MoMo, Orange Money, cards) · Stripe (USD/EUR). Test mode only." />
      <Panel title={t("admin.payments")} action={<Badge tone="warning">TEST MODE</Badge>}>
        <DataTable
          head={[t("common.date"), "Company", "Provider", "Amount", "Reference", t("common.status")]}
          rows={d.payments.map((p) => [
            formatDate(p.createdAt, locale), d.companies.find((c) => c.id === p.companyId)?.displayName, p.provider,
            p.amount ? formatMoney(p.amount, p.currency, locale) : `TBC (${p.currency})`, <code key="r" className="text-xs">{p.providerRef}</code>,
            <Badge key="s" tone={p.status === "succeeded" ? "success" : "warning"}>{p.status}</Badge>,
          ])}
        />
      </Panel>
    </div>
  );
}
