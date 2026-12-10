import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth/session";
import { visibleThreads } from "@/lib/chat/service";
import { db } from "@/lib/data/store";
import { canSeeCompanyInThread } from "@/lib/data/queries";
import { InboxList } from "@/components/chat/inbox-list";

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/messages");
  const t = await getTranslations();
  const locale = await getLocale();
  const d = db();
  const threads = visibleThreads(v).map((th) => {
    const last = [...d.messages].reverse().find((m) => m.threadId === th.id && canSeeCompanyInThread(v, th, m.senderCompanyId));
    const others = th.participantCompanyIds.filter((c) => c !== v.company?.id && canSeeCompanyInThread(v, th, c)).map((c) => d.companies.find((x) => x.id === c)?.displayName ?? "");
    const readAt = v.company ? th.readAt[v.company.id] ?? "" : "";
    const unread = v.company ? d.messages.filter((m) => m.threadId === th.id && m.senderCompanyId !== v.company!.id && m.createdAt > readAt && canSeeCompanyInThread(v, th, m.senderCompanyId)).length : 0;
    return {
      id: th.id, kind: th.kind, subject: th.subject, frozen: th.frozen, lastAt: th.lastMessageAt, unread,
      counterpart: th.kind === "support" && !v.isStaff ? "ATA trade desk" : others.join(", ") || "ATA trade desk",
      preview: last ? (last.kind === "text" ? last.body : last.kind === "system" ? "" : `· ${t(`chat.cards.${last.kind}` as "chat.cards.quote")}`) : "",
      flagged: d.messages.some((m) => m.threadId === th.id && m.flags.length),
    };
  });
  return (
    <div className="-mx-4 -my-6 grid h-[calc(100dvh-4rem)] grid-cols-1 [&>*]:min-w-0 sm:-mx-6 lg:-mx-10 lg:-my-10 lg:grid-cols-[340px_1fr]">
      <InboxList threads={threads} locale={locale} staff={v.isStaff} />
      <div className="min-h-0 min-w-0">{children}</div>
    </div>
  );
}
