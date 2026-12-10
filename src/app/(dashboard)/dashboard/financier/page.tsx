import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Banknote, FileStack, Landmark, Send, ShieldCheck } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { MandateForm, OfferDialog } from "@/components/dashboard/forms";
import { EmptyState } from "@/components/sections/common";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { countryName, formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Financier dashboard" };

export default async function FinancierDashboard() {
  const v = await getViewer();
  if (!v?.company) redirect("/login");
  if (!v.company.roles.includes("financier")) redirect("/onboarding");
  const t = await getTranslations();
  if (!v.canTrade) {
    return (
      <div>
        <PageTitle title={t("dashboard.pipeline")} sub={v.company.displayName} />
        <p className="rounded-2xl bg-warning-soft p-4 text-sm text-warning-foreground" data-testid="financier-blocker">{v.blocker ? t(`gate.blockers.${v.blocker}`) : null} <Link href="/onboarding" className="font-semibold underline">{t("onboarding.statusTitle")}</Link></p>
      </div>
    );
  }
  const locale = await getLocale();
  const d = db();
  const c = v.company;
  const mandate = d.mandates.find((m) => m.financierCompanyId === c.id);
  // Only requests routed to this financier (mandate match + member consent)
  const packs = d.financeRequests.filter((r) => r.recipientFinancierIds.includes(c.id));
  const offers = d.financeOffers.filter((o) => o.financierCompanyId === c.id);
  const countries = [...new Set(d.companies.filter((x) => x.roles.includes("supplier")).map((x) => x.country))].map((code) => ({ code, label: countryName(code, locale) }));

  return (
    <div>
      <PageTitle title={t("dashboard.pipeline")} sub={`${c.displayName} · ${t("dealRoom.disclaimer")}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("dashboard.dealPacks")} value={packs.length} icon={<FileStack />} />
        <Stat label={t("dashboard.offers")} value={offers.length} icon={<Send />} tone="success" />
        <Stat label="Accepted" value={offers.filter((o) => o.status === "accepted").length} icon={<ShieldCheck />} tone="gold" />
        <Stat label="Mandate" value={mandate ? `${formatMoney(mandate.minAmountUsd, "USD", locale)}–${formatMoney(mandate.maxAmountUsd, "USD", locale)}` : "—"} icon={<Landmark />} tone="warning" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Panel title={t("dashboard.dealPacks")}>
          <DataTable
            head={[t("audience.financiers.instruments"), "USD", t("common.category"), t("common.country"), "Level", ""]}
            rows={packs.map((r) => {
              const kyc = (r.dealPack as { kyc: { verificationLevel: number; ataCertified: boolean } }).kyc;
              const mine = offers.find((o) => o.requestId === r.id);
              const thread = d.threads.find((x) => x.kind === "finance" && x.rfqId === r.id && x.participantCompanyIds.includes(c.id));
              return [
                <span key="i" className="font-semibold">{t(`instruments.${r.instrument}`)}</span>,
                formatMoney(r.amountUsd, "USD", locale),
                (t.raw(`categories.${r.sector}`) as string[])[0],
                countryName(r.country, locale),
                <Badge key="l" tone={kyc.ataCertified ? "gold" : "primary"}>L{kyc.verificationLevel}</Badge>,
                <div key="a" className="flex gap-2">
                  {mine ? <Badge tone="success">{mine.status}</Badge> : <OfferDialog requestId={r.id} amount={r.amountUsd} />}
                  {thread ? <Button asChild size="sm" variant="ghost"><Link href={`/messages/${thread.id}`}>Chat</Link></Button> : null}
                </div>,
              ];
            })}
            empty={<EmptyState icon={<Banknote />} title={t("dashboard.noPacks")} body={t("audience.financiers.benefits.0.1")} />}
          />
          {packs.length ? <p className="mt-4 text-xs text-muted-foreground">{formatDate(packs[0].consentAt, locale)} · consent recorded</p> : null}
        </Panel>
        <Panel title={t("dashboard.mandate")}>
          <MandateForm initial={mandate} categories={d.categories.map((x) => x.id)} countries={countries} />
        </Panel>
      </div>
    </div>
  );
}
