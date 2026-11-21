import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Bell, MessageSquare, AlertTriangle, FileText, Inbox, Landmark } from "lucide-react";
import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";
import { PageTitle } from "@/components/dashboard/bits";
import { MarkAllRead } from "@/components/dashboard/forms";
import { EmptyState } from "@/components/sections/common";
import { Stagger, StaggerItem } from "@/components/motion";
import { cn, relativeTime } from "@/lib/utils";

export const metadata = { title: "Notifications" };
const icon = { message: MessageSquare, alert: AlertTriangle, document: FileText, rfq: Inbox, finance: Landmark } as Record<string, typeof Bell>;

export default async function Notifications() {
  const v = await getViewer();
  if (!v) redirect("/login");
  const t = await getTranslations();
  const locale = await getLocale();
  const list = db().notifications.filter((n) => n.userId === v.user.id);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t("dashboard.notifications")} action={list.some((n) => !n.readAt) ? <MarkAllRead label="✓ Mark all read" /> : null} />
      {list.length ? (
        <Stagger className="space-y-2">
          {list.map((n) => {
            const I = icon[n.kind] ?? Bell;
            return (
              <StaggerItem key={n.id}>
                <Link href={n.link ?? "#"} className={cn("flex items-center gap-4 rounded-2xl border p-4 transition-colors hover:border-primary/40", n.readAt ? "border-border bg-surface" : "border-primary/30 bg-primary/5")}>
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><I className="size-5" aria-hidden /></span>
                  <span className="flex-1"><span className={cn("block", !n.readAt && "font-semibold")}>{n.title}</span><span className="text-xs text-muted-foreground">{relativeTime(n.createdAt, locale)}</span></span>
                  {!n.readAt ? <span className="size-2.5 rounded-full bg-gold" aria-label="unread" /> : null}
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      ) : <EmptyState icon={<Bell />} title={t("common.empty")} />}
    </div>
  );
}
