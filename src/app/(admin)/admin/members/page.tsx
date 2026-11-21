import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { MemberControls } from "@/components/admin/controls";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { Badge } from "@/components/ui/primitives";
import { countryName } from "@/lib/utils";

export default async function Members() {
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const plans = d.plans.map((p) => p.id);
  return (
    <div>
      <PageTitle title={t("admin.members")} sub={`${d.companies.length}`} />
      <Panel title={t("admin.members")}>
        <DataTable
          head={["Company", t("common.country"), "Roles", t("common.status"), "Level", t("common.actions")]}
          rows={d.companies.map((c) => {
            const m = [...d.memberships].reverse().find((x) => x.companyId === c.id);
            return [
              <span key="n" className="font-semibold">{c.displayName}</span>,
              countryName(c.country, locale),
              <span key="r" className="text-xs">{c.roles.map((r) => t(`roles.${r}`)).join(", ")}</span>,
              <Badge key="s" tone={c.state === "active" ? "success" : c.state === "suspended" ? "danger" : "warning"}>{t(`states.${c.state}`)}</Badge>,
              <VerificationBadge key="l" level={c.verificationLevel} paused={c.badgePaused} />,
              <MemberControls key="a" companyId={c.id} state={c.state} level={c.verificationLevel} planId={m?.planId} plans={plans} />,
            ];
          })}
        />
      </Panel>
    </div>
  );
}
