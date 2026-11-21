import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarCheck, Inbox, Truck } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel, Stat } from "@/components/dashboard/bits";
import { ServiceStatusButtons } from "@/components/dashboard/forms";
import { EmptyState } from "@/components/sections/common";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Service provider dashboard" };

export default async function ProviderDashboard() {
  const v = await getViewer();
  if (!v?.company) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const reqs = d.serviceRequests.filter((r) => r.providerCompanyId === v.company!.id);
  const modes = t.raw("audience.logistics.modes") as Record<string, string>;
  return (
    <div>
      <PageTitle title={t("dashboard.requests")} sub={v.company.displayName} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t("dashboard.requests")} value={reqs.filter((r) => r.status === "requested").length} icon={<Inbox />} />
        <Stat label="Quoted" value={reqs.filter((r) => r.status === "quoted").length} icon={<Truck />} tone="gold" />
        <Stat label={t("dashboard.bookings")} value={reqs.filter((r) => r.status === "booked" || r.status === "completed").length} icon={<CalendarCheck />} tone="success" />
      </div>
      <Panel title={t("dashboard.requests")} className="mt-6">
        <DataTable
          head={["Mode", "Details", t("marketplace.supplier"), t("common.date"), t("common.status"), ""]}
          rows={reqs.map((r) => [
            <Badge key="m" tone="primary">{modes[r.mode] ?? r.mode}</Badge>, r.details,
            d.companies.find((c) => c.id === r.requesterCompanyId)?.displayName.replace(/^Demo \w+ · /, ""),
            formatDate(r.createdAt, locale), <Badge key="s" tone={r.status === "completed" ? "success" : "warning"}>{r.status}</Badge>,
            <ServiceStatusButtons key="b" id={r.id} status={r.status} />,
          ])}
          empty={<EmptyState icon={<Truck />} title={t("common.empty")} />}
        />
      </Panel>
      <Panel title={t("dashboard.services")} className="mt-6">
        <div className="flex flex-wrap gap-2">{Object.entries(modes).map(([k, l]) => <Badge key={k} tone="outline" className="px-3 py-1.5 text-sm">{l}</Badge>)}</div>
      </Panel>
    </div>
  );
}
