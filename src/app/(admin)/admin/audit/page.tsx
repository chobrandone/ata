import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { formatDate } from "@/lib/utils";

export default async function Audit() {
  const v = await getViewer();
  if (v?.user.staffRole !== "admin") redirect("/admin");
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const d = db();
  return (
    <div>
      <PageTitle title={t("audit")} sub="Every staff access to a conversation and every decision is recorded here." />
      <Panel title={t("audit")}>
        <DataTable
          head={["When", "Actor", "Action", "Target", "Details"]}
          rows={d.audit.map((a) => [
            formatDate(a.createdAt, locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }),
            d.users.find((u) => u.id === a.actorUserId)?.fullName ?? a.actorUserId,
            <code key="a" className="text-primary">{a.action}</code>,
            `${a.targetType}:${a.targetId}`,
            <code key="m" className="text-xs text-muted-foreground">{a.meta ? JSON.stringify(a.meta) : ""}</code>,
          ])}
          empty={<p className="text-sm text-muted-foreground">—</p>}
        />
      </Panel>
    </div>
  );
}
