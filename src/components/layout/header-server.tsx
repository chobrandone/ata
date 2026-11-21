import { getViewer } from "@/lib/auth/session";
import { dashboardHref, unreadCount } from "@/lib/data/queries";
import { SiteHeader } from "./site-header";

export async function HeaderServer() {
  const v = await getViewer();
  return (
    <SiteHeader
      viewer={v ? { name: v.user.fullName, unread: unreadCount(v), dashboardHref: dashboardHref(v), canChat: v.canTrade || v.isStaff } : null}
    />
  );
}
