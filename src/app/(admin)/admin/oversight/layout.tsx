import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth/session";
import { visibleThreads } from "@/lib/chat/service";
import { db } from "@/lib/data/store";
import { InboxList } from "@/components/chat/inbox-list";

export default async function OversightLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v?.isStaff) redirect("/");
  const locale = await getLocale();
  const t = await getTranslations("chat");
  const d = db();
  const threads = visibleThreads(v).map((th) => {
    const last = [...d.messages].reverse().find((m) => m.threadId === th.id);
    return {
      id: th.id, kind: th.kind, subject: th.subject, frozen: th.frozen, lastAt: th.lastMessageAt, unread: 0,
      counterpart: th.participantCompanyIds.map((c) => d.companies.find((x) => x.id === c)?.displayName.replace(/^Demo \w+ · /, "")).join(" ↔ "),
      preview: last?.kind === "text" ? last.body : last && last.kind !== "system" ? `· ${t(`cards.${last.kind}` as "cards.quote")}` : "",
      flagged: d.messages.some((m) => m.threadId === th.id && m.flags.length > 0),
    };
  });
  return (
    <div className="-mx-4 -my-6 grid h-[calc(100dvh-4rem)] grid-cols-1 [&>*]:min-w-0 sm:-mx-6 lg:-mx-10 lg:-my-10 lg:grid-cols-[360px_1fr]">
      <InboxList threads={threads} locale={locale} staff />
      <div className="min-h-0 min-w-0">{children}</div>
    </div>
  );
}
