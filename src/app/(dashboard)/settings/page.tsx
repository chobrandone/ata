import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { KeyRound, ShieldCheck } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { DataTable, PageTitle, Panel } from "@/components/dashboard/bits";
import { SettingsForm } from "@/components/dashboard/forms";
import { Badge } from "@/components/ui/primitives";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const v = await getViewer();
  if (!v) redirect("/login");
  const t = await getTranslations();
  const team = v.company ? db().users.filter((u) => u.companyId === v.company!.id) : [v.user];
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageTitle title={t("dashboard.settings")} sub={v.user.email} />
      <Panel title={t("auth.fullName")}><SettingsForm fullName={v.user.fullName} locale={v.user.locale} /></Panel>
      <Panel title={t("dashboard.team")}>
        <DataTable head={[t("auth.fullName"), t("auth.email"), ""]} rows={team.map((u) => [u.fullName, u.email, <Badge key="r" tone="primary">{u.id === v.user.id ? "you" : "member"}</Badge>])} />
      </Panel>
      <Panel title={t("dashboard.security")}>
        <ul className="space-y-3 text-sm">
          <li className="flex items-center gap-3"><ShieldCheck className="size-5 text-success" aria-hidden /> Session cookie: HttpOnly, SameSite=Lax, signed.</li>
          <li className="flex items-center gap-3"><KeyRound className="size-5 text-primary" aria-hidden /> Password reset and two-factor sign-in are handled by Supabase Auth in production.</li>
        </ul>
      </Panel>
    </div>
  );
}
