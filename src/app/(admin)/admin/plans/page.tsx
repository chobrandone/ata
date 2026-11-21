import { getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { PageTitle, Panel } from "@/components/dashboard/bits";
import { PriceEditor } from "@/components/admin/controls";

export default async function PlansAdmin() {
  const t = await getTranslations();
  const plans = [...db().plans].filter((p) => p.period !== "free").sort((a, b) => a.sort - b.sort);
  return (
    <div>
      <PageTitle title={t("admin.plans")} sub={`${t("common.priceTbc")} = empty`} />
      <Panel title={t("admin.plans")}>
        <ul className="divide-y divide-border">
          {plans.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between">
              <span className="font-semibold">{(t.raw(`membership.plans.${p.id}`) as string[])[0]}</span>
              <PriceEditor planId={p.id} xaf={p.priceXaf} usd={p.priceUsd} eur={p.priceEur} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
