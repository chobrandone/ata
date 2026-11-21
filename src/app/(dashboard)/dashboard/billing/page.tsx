import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CreditCard } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { EmptyState } from "@/components/sections/common";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Billing" };

export default async function Billing() {
  const v = await getViewer();
  if (!v?.company) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const pays = db().payments.filter((p) => p.companyId === v.company!.id);
  const m = v.membership;
  return (
    <div>
      <PageTitle title={t("dashboard.billing")} sub="Test mode only: no real payment is collected." />
      <Panel title={t("membership.current")} action={<Badge tone="warning">TEST MODE</Badge>}>
        {m ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-display text-xl font-bold">{(t.raw(`membership.plans.${m.planId}`) as string[])[0]}</p>
            <Badge tone={m.paid ? "success" : "warning"}>{m.paid ? "paid" : "unpaid"}</Badge>
            <Badge tone={m.approvedAt ? "success" : "warning"}>{m.approvedAt ? t("states.active") : t("states.pending")}</Badge>
            {m.endsAt ? <span className="text-sm text-muted-foreground">{t("dashboard.expires", { date: formatDate(m.endsAt, locale) })}</span> : null}
          </div>
        ) : <Button asChild><Link href="/onboarding">{t("onboarding.plan")}</Link></Button>}
      </Panel>
      <Panel title="Payments" className="mt-6">
        <DataTable
          head={[t("common.date"), "Provider", "Amount", "Reference", t("common.status")]}
          rows={pays.map((p) => [formatDate(p.createdAt, locale), p.provider, p.amount ? formatMoney(p.amount, p.currency, locale) : `${t("common.priceTbc")} (${p.currency})`, <code key="r" className="text-xs">{p.providerRef}</code>, <Badge key="s" tone={p.status === "succeeded" ? "success" : "warning"}>{p.status} · test</Badge>])}
          empty={<EmptyState icon={<CreditCard />} title={t("common.empty")} />}
        />
      </Panel>
    </div>
  );
}
