import "server-only";
import { getTranslations } from "next-intl/server";
import type { ShellSection } from "@/components/layout/app-shell";
import type { Viewer } from "./session";
import { db } from "@/lib/data/store";
import { unreadCount } from "@/lib/data/queries";

/** Role-based sidebar. A company with several roles sees every relevant workspace. */
export async function memberSections(v: Viewer): Promise<ShellSection[]> {
  const t = await getTranslations();
  const roles = v.company?.roles ?? [];
  const unread = unreadCount(v);
  const sections: ShellSection[] = [
    { links: [
      { href: "/onboarding", label: t("onboarding.statusTitle"), icon: "ShieldCheck" },
      { href: "/messages", label: t("common.messages"), icon: "MessageSquare", badge: unread },
      { href: "/notifications", label: t("dashboard.notifications"), icon: "Bell" },
    ] },
  ];
  if (roles.includes("supplier")) sections.push({ title: t("roles.supplier"), links: [
    { href: "/dashboard/supplier", label: t("dashboard.overview"), icon: "LayoutDashboard" },
    { href: "/dashboard/supplier?tab=products", label: t("dashboard.products"), icon: "Package" },
    { href: "/dashboard/supplier?tab=rfqs", label: t("dashboard.rfqs"), icon: "Inbox" },
    { href: "/dashboard/supplier?tab=verification", label: t("dashboard.verification"), icon: "ShieldCheck" },
  ] });
  if (roles.includes("local_buyer") || roles.includes("international_buyer")) sections.push({ title: t("roles.buyer"), links: [
    { href: "/dashboard/buyer", label: t("dashboard.overview"), icon: "LayoutDashboard" },
    { href: "/suppliers", label: t("dashboard.directory"), icon: "Building2" },
    { href: "/dashboard/buyer?tab=rfqs", label: t("dashboard.rfqs"), icon: "ClipboardList" },
    { href: "/dashboard/buyer?tab=orders", label: t("dashboard.orders"), icon: "Handshake" },
  ] });
  if (roles.includes("financier")) sections.push({ title: t("roles.financier"), links: [
    { href: "/dashboard/financier", label: t("dashboard.pipeline"), icon: "Landmark" },
  ] });
  if (roles.includes("service_provider")) sections.push({ title: t("roles.service_provider"), links: [
    { href: "/dashboard/provider", label: t("dashboard.requests"), icon: "Truck" },
  ] });
  if (roles.includes("trainee") || db().enrolments.some((e) => e.userId === v.user.id)) sections.push({ title: t("academy.eyebrow"), links: [
    { href: "/dashboard/academy", label: t("dashboard.academy"), icon: "BookOpen" },
  ] });
  sections.push({ links: [
    { href: "/dashboard/billing", label: t("dashboard.billing"), icon: "Wallet" },
    { href: "/settings", label: t("dashboard.settings"), icon: "Settings" },
  ] });
  return sections;
}

export async function staffSections(v: Viewer): Promise<ShellSection[]> {
  const t = await getTranslations("admin");
  const d = db();
  const queue = d.verificationRequests.filter((r) => r.status === "submitted" || r.status === "in_review").length;
  const tv = await getTranslations("verify");
  const assessments = d.enrolments.filter((e) => !e.certificateSerial && e.completedModules.length >= d.modules.length).length;
  const reports = d.reports.filter((r) => r.status !== "closed").length;
  const isAdmin = v.user.staffRole === "admin";
  return [
    { links: [{ href: "/admin", label: t("kpis"), icon: "Gauge" }] },
    { title: "Verification", links: [
      { href: "/admin/queue", label: t("queue"), icon: "FileClock", badge: queue },
      { href: "/admin/members", label: t("members"), icon: "Users" },
      { href: "/admin/inspections", label: t("inspections"), icon: "ShieldCheck" },
      { href: "/admin/academy", label: tv("assessments"), icon: "BookOpen", badge: assessments },
    ] },
    { title: "Trade desk", links: [
      { href: "/admin/oversight", label: t("oversight"), icon: "MessageSquare" },
      { href: "/admin/reports", label: t("reports"), icon: "ShieldAlert", badge: reports },
      { href: "/admin/finance", label: t("finance"), icon: "Landmark" },
    ] },
    ...(isAdmin ? [{ title: "Admin", links: [
      { href: "/admin/content", label: t("content"), icon: "Newspaper" as const },
      { href: "/admin/market-access", label: t("marketAccess"), icon: "Globe2" as const },
      { href: "/admin/plans", label: t("plans"), icon: "Tags" as const },
      { href: "/admin/payments", label: t("payments"), icon: "Wallet" as const },
      { href: "/admin/audit", label: t("audit"), icon: "ScrollText" as const },
    ] }] : []),
  ];
}

export function unreadNotifications(v: Viewer) {
  return db().notifications.filter((n) => n.userId === v.user.id && !n.readAt).length;
}
