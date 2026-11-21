import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getViewer } from "@/lib/auth/session";
import { staffSections, unreadNotifications } from "@/lib/auth/shell";
import { getTranslations } from "next-intl/server";

export const metadata = { robots: { index: false }, title: "Back office" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/admin");
  if (!v.isStaff) redirect("/");
  const t = await getTranslations("roles");
  return (
    <AppShell sections={await staffSections(v)} staff unreadNotifications={unreadNotifications(v)} user={{ name: v.user.fullName, company: t(v.user.staffRole!) }}>
      {children}
    </AppShell>
  );
}
