import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { AlertTriangle, BookOpen, FileText, Inbox, MessageSquare, Package, ShieldCheck } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { isListedSupplier } from "@/lib/domain/access";
import { DataTable, PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { AddProductDialog, QuoteDialog } from "@/components/dashboard/forms";
import { LevelProgression } from "@/components/brand/level-progression";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { CategoryArt } from "@/components/brand/category-art";
import { EmptyState } from "@/components/sections/common";
import { Badge, Progress } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { countryName, formatDate, isoDateInDays } from "@/lib/utils";

export const metadata = { title: "Supplier dashboard" };

export default async function SupplierDashboard({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const v = await getViewer();
  if (!v?.company) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const c = v.company;
  const products = d.products.filter((p) => p.companyId === c.id);
  const rfqs = d.rfqs.filter((r) => r.status === "open" && (c.categories.includes(r.categoryId)));
  const myQuotes = d.quotes.filter((q) => q.supplierCompanyId === c.id);
  const docs = d.documents.filter((x) => x.companyId === c.id);
  const enrol = d.enrolments.find((e) => e.userId === v.user.id);
  const listed = isListedSupplier(c);
  const horizon = isoDateInDays(60);
  const soon = docs.filter((x) => x.expiresAt && x.expiresAt < horizon);

  const productsPanel = (
    <Panel title={t("dashboard.products")} action={<AddProductDialog categories={d.categories.map((x) => x.id)} disabled={!listed} />}>
      {products.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.map((p) => (
            <li key={p.id} className="flex gap-3 rounded-xl border border-border p-3">
              <span className="size-16 shrink-0 overflow-hidden rounded-lg"><CategoryArt id={p.categoryId} /></span>
              <div className="min-w-0">
                <Link href={`/marketplace/${p.id}`} className="font-semibold hover:text-primary">{p.name}</Link>
                <p className="text-xs text-muted-foreground">HS {p.hsCode} · MOQ {p.moq}</p>
                <p className="text-xs text-muted-foreground">{p.availableVolume}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={<Package />} title={t("dashboard.noProducts")} body={!listed ? t("levels.l2.1") : undefined} />}
    </Panel>
  );

  const rfqPanel = (
    <Panel title={t("dashboard.rfqs")}>
      <DataTable
        head={["RFQ", t("chat.quantity"), t("chat.incoterm"), t("common.date"), ""]}
        rows={rfqs.map((r) => [
          <span key="t" className="font-semibold">{r.title}</span>,
          r.quantity, r.incoterm, formatDate(r.closesAt, locale),
          myQuotes.some((q) => q.rfqId === r.id) ? <Badge key="q" tone="success">✓ {t("dashboard.quotes")}</Badge> : <QuoteDialog key="q" rfqId={r.id} title={r.title} disabled={!v.canTrade} />,
        ])}
        empty={<EmptyState icon={<Inbox />} title={t("dashboard.noRfqs")} />}
      />
    </Panel>
  );

  const verificationPanel = (
    <Panel title={t("dashboard.verification")} action={<VerificationBadge level={c.verificationLevel} checkedAt={c.verificationCheckedAt} paused={c.badgePaused} showDate />}>
      <LevelProgression current={c.verificationLevel} levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} />
      <h3 className="mt-8 font-semibold">{t("dashboard.documents")}</h3>
      <DataTable
        head={[t("dashboard.documents"), t("common.status"), t("common.date")]}
        rows={docs.map((x) => [
          <span key="k">{(t.raw("onboarding.docKinds") as Record<string, string>)[x.kind]} <span className="text-muted-foreground">· {x.fileName}</span></span>,
          <Badge key="s" tone={x.status === "accepted" ? "success" : x.status === "expired" ? "danger" : "warning"}>{x.status}</Badge>,
          x.expiresAt ? (x.status === "expired" ? t("dashboard.expired") : t("dashboard.expires", { date: formatDate(x.expiresAt, locale) })) : "—",
        ])}
      />
      <Button asChild variant="outline" className="mt-4"><Link href="/onboarding"><FileText aria-hidden /> {t("onboarding.docs")}</Link></Button>
    </Panel>
  );

  return (
    <div>
      <PageTitle title={t("dashboard.welcome", { name: v.user.fullName })} sub={`${c.displayName} · ${countryName(c.country, locale)}`} action={<Button asChild variant="outline"><Link href="/messages"><MessageSquare aria-hidden /> {t("common.messages")}</Link></Button>} />
      {c.badgePaused ? <p className="mb-6 flex items-start gap-2 rounded-2xl bg-warning-soft p-4 text-sm text-warning-foreground"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{t("levels.pausedHelp")}</p> : null}
      {v.blocker ? <p className="mb-6 rounded-2xl bg-warning-soft p-4 text-sm text-warning-foreground">{t(`gate.blockers.${v.blocker}`)} <Link href="/onboarding" className="font-semibold underline">{t("onboarding.statusTitle")}</Link></p> : null}
      {tab === "products" ? productsPanel : tab === "rfqs" ? rfqPanel : tab === "verification" ? verificationPanel : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("dashboard.products")} value={products.length} icon={<Package />} />
            <Stat label={t("dashboard.rfqs")} value={rfqs.length} icon={<Inbox />} tone="success" />
            <Stat label={t("dashboard.quotes")} value={myQuotes.length} icon={<FileText />} tone="gold" />
            <Stat label={t("dashboard.verification")} value={`L${c.verificationLevel}`} hint={t(`levels.short.${c.verificationLevel}`)} icon={<ShieldCheck />} tone="warning" />
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] [&>*]:min-w-0">
            {rfqPanel}
            <div className="space-y-6">
              <Panel title={t("dashboard.nextSteps")}>
                <ul className="space-y-2 text-sm">
                  {soon.map((x) => <li key={x.id} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 text-warning" aria-hidden />{(t.raw("onboarding.docKinds") as Record<string, string>)[x.kind]} · {x.status === "expired" ? t("dashboard.expired") : t("dashboard.expires", { date: formatDate(x.expiresAt, locale) })}</li>)}
                  {c.verificationLevel < 4 ? <li><Link href="/academy" className="font-semibold text-primary hover:underline">{t("levels.l4.0")} →</Link></li> : null}
                  <li><Link href={`/supplier/${c.id}`} className="font-semibold text-primary hover:underline">{t("dashboard.storefront")} →</Link></li>
                </ul>
              </Panel>
              <Panel title={t("dashboard.academy")} action={<BookOpen className="size-4 text-primary" aria-hidden />}>
                {enrol ? (
                  <>
                    <Progress value={(enrol.completedModules.length / d.modules.length) * 100} label={t("dashboard.progress")} />
                    <p className="mt-2 text-sm text-muted-foreground">{enrol.completedModules.length}/{d.modules.length} · {enrol.certificateSerial ?? ""}</p>
                  </>
                ) : <Button asChild size="sm" variant="outline"><Link href="/academy#cohorts">{t("home.academy.register")}</Link></Button>}
              </Panel>
            </div>
          </div>
          {productsPanel}
        </div>
      )}
    </div>
  );
}
