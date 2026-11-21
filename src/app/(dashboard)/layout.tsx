import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/layout/app-shell";
import { getViewer } from "@/lib/auth/session";
import { memberSections, staffSections, unreadNotifications } from "@/lib/auth/shell";

export const metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login");
  const t = await getTranslations("states");
  const sections = v.isStaff ? await staffSections(v) : await memberSections(v);
  return (
    <AppShell
      sections={sections}
      staff={v.isStaff}
      unreadNotifications={unreadNotifications(v)}
      user={{ name: v.user.fullName, company: v.company?.displayName, state: v.company?.state, stateLabel: v.company ? t(v.company.state) : undefined }}
    >
      {children}
    </AppShell>
  );
}
