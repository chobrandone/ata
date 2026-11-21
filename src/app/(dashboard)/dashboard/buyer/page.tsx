import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Bookmark, ClipboardList, Handshake, MessageSquare, Search } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { searchSuppliers } from "@/lib/data/queries";
import { DataTable, PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { RfqDialog, SaveSupplierButton } from "@/components/dashboard/forms";
import { SupplierCardView } from "@/components/market/cards";
import { EmptyState } from "@/components/sections/common";
import { Badge, Progress } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/utils";

export const metadata = { title: "Buyer dashboard" };

export default async function BuyerDashboard({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const v = await getViewer();
  if (!v?.company) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const c = v.company;
  const rfqs = d.rfqs.filter((r) => r.buyerCompanyId === c.id);
  const saved = d.savedSuppliers.filter((s) => s.userId === v.user.id).map((s) => s.companyId);
  const savedCards = searchSuppliers(v).filter((s) => saved.includes(s.id));
  const deals = d.dealRooms.filter((x) => x.buyerCompanyId === c.id);

  const rfqPanel = (
    <Panel title={t("dashboard.rfqs")} action={<RfqDialog categories={d.categories.map((x) => x.id)} disabled={!v.canTrade} />}>
      <DataTable
        head={["RFQ", t("chat.quantity"), t("dashboard.quotes"), t("common.status"), ""]}
        rows={rfqs.map((r) => {
          const quotes = d.quotes.filter((q) => q.rfqId === r.id);
          return [
            <span key="t" className="font-semibold">{r.title}</span>, r.quantity,
            <Badge key="q" tone="primary">{quotes.length}</Badge>,
            <Badge key="s" tone={r.status === "open" ? "success" : "neutral"}>{r.status}</Badge>,
            r.threadId ? <Button key="c" asChild size="sm" variant="outline"><Link href={`/messages/${r.threadId}`}>{t("dashboard.compareQuotes")}</Link></Button> : <span key="c" className="text-xs text-muted-foreground">{formatDate(r.closesAt, locale)}</span>,
          ];
        })}
        empty={<EmptyState icon={<ClipboardList />} title={t("dashboard.newRfq")} body={t("nav.items.submitRfq.1")} />}
      />
    </Panel>
  );

  const orders = (
    <Panel title={t("dashboard.orders")}>
      {deals.length ? (
        <ul className="space-y-4">
          {deals.map((dr) => {
            const done = dr.milestones.filter((m) => m.doneAt).length;
            return (
              <li key={dr.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{dr.productSummary}</p>
                  <Button asChild size="sm" variant="outline"><Link href={`/messages/${dr.threadId}`}>Deal Room</Link></Button>
                </div>
                <p className="text-xs text-muted-foreground">{dr.contractValueUsd ? formatMoney(dr.contractValueUsd, "USD", locale) : t("common.priceTbc")} · {dr.stage}</p>
                <Progress value={(done / dr.milestones.length) * 100} className="mt-3" label={t("chat.milestones")} />
                <ol className="mt-3 flex flex-wrap gap-2 text-xs">
                  {dr.milestones.map((m) => <li key={m.id}><Badge tone={m.doneAt ? "success" : "neutral"} className="capitalize">{m.label} · {formatDate(m.dueOn, locale, { day: "numeric", month: "short" })}</Badge></li>)}
                </ol>
              </li>
            );
          })}
        </ul>
      ) : <EmptyState icon={<Handshake />} title={t("common.empty")} />}
    </Panel>
  );

  return (
    <div>
      <PageTitle title={t("dashboard.welcome", { name: v.user.fullName })} sub={c.displayName} action={<div className="flex gap-2"><Button asChild variant="outline"><Link href="/suppliers"><Search aria-hidden /> {t("dashboard.directory")}</Link></Button><Button asChild><Link href="/messages"><MessageSquare aria-hidden /> {t("common.messages")}</Link></Button></div>} />
      {v.blocker ? <p className="mb-6 rounded-2xl bg-warning-soft p-4 text-sm text-warning-foreground" data-testid="buyer-blocker">{t(`gate.blockers.${v.blocker}`)} <Link href="/onboarding" className="font-semibold underline">{t("onboarding.statusTitle")}</Link></p> : null}
      {tab === "rfqs" ? rfqPanel : tab === "orders" ? orders : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("dashboard.rfqs")} value={rfqs.length} icon={<ClipboardList />} />
            <Stat label={t("dashboard.quotes")} value={d.quotes.filter((q) => rfqs.some((r) => r.id === q.rfqId)).length} icon={<MessageSquare />} tone="success" />
            <Stat label={t("dashboard.saved")} value={saved.length} icon={<Bookmark />} tone="gold" />
            <Stat label={t("dashboard.orders")} value={deals.length} icon={<Handshake />} tone="warning" />
          </div>
          {rfqPanel}
          <Panel title={t("dashboard.saved")}>
            {savedCards.length ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {savedCards.map((s) => <div key={s.id} className="space-y-2"><SupplierCardView s={s} /><SaveSupplierButton companyId={s.id} saved /></div>)}
              </div>
            ) : <EmptyState icon={<Bookmark />} title={t("common.empty")} action={<Button asChild variant="outline"><Link href="/suppliers">{t("dashboard.directory")}</Link></Button>} />}
          </Panel>
          {orders}
        </div>
      )}
    </div>
  );
}
