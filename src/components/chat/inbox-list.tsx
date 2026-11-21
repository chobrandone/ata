"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import { Flag, Headset, Lock, Search } from "lucide-react";
import { cn, relativeTime } from "@/lib/utils";
import { openSupportAction } from "@/app/actions/chat";

export interface InboxThread { id: string; kind: string; subject: string; frozen: boolean; lastAt: string; unread: number; counterpart: string; preview: string; flagged: boolean }

const kindTone: Record<string, string> = {
  inquiry: "bg-primary/10 text-primary",
  rfq: "bg-sky/20 text-primary",
  deal_room: "bg-gold/20 text-warning-foreground",
  finance: "bg-success-soft text-success-foreground",
  support: "bg-muted text-muted-foreground",
};

export function InboxList({ threads, locale, staff }: { threads: InboxThread[]; locale: string; staff: boolean }) {
  const t = useTranslations("chat");
  const pathname = usePathname();
  const router = useRouter();
  const [filter, setFilter] = React.useState<string>("all");
  const [q, setQ] = React.useState("");
  const inThread = pathname.split("/").length > 2;
  const list = threads.filter((th) => (filter === "all" || th.kind === filter) && `${th.subject} ${th.counterpart}`.toLowerCase().includes(q.toLowerCase()));
  const base = staff && pathname.startsWith("/admin") ? "/admin/oversight" : "/messages";

  return (
    <aside className={cn("flex min-h-0 flex-col border-r border-border bg-surface", inThread && "hidden lg:flex")} aria-label={t("inbox")}>
      <div className="space-y-3 border-b border-border p-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-extrabold">{t("inbox")}</h1>
          {!staff ? (
            <button type="button" onClick={async () => { const r = await openSupportAction(); if (r.ok) router.push(`/messages/${r.threadId}`); }} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-primary/10 hover:text-primary">
              <Headset className="size-3.5" aria-hidden /> {t("kinds.support")}
            </button>
          ) : null}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="inbox-q" className="sr-only">Search</label>
          <input id="inbox-q" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15" />
        </div>
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]" role="tablist">
          {["all", "inquiry", "rfq", "deal_room", "finance", "support"].map((k) => (
            <button key={k} role="tab" aria-selected={filter === k} type="button" onClick={() => setFilter(k)} className={cn("relative shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold", filter === k ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {filter === k ? <motion.span layoutId="inbox-filter" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 450, damping: 34 }} /> : null}
              <span className="relative">{k === "all" ? t("all") : t(`kinds.${k}`)}</span>
            </button>
          ))}
        </div>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="inbox">
        {list.length === 0 ? <li className="p-8 text-center text-sm text-muted-foreground">{t("noThreads")}</li> : null}
        {list.map((th, i) => {
          const active = pathname.endsWith(`/${th.id}`);
          return (
            <motion.li key={th.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <Link href={`${base}/${th.id}`} aria-current={active ? "page" : undefined} className={cn("flex gap-3 border-b border-border/60 px-4 py-3.5 transition-colors", active ? "bg-primary/5" : "hover:bg-muted/50")}>
                <span className={cn("mt-0.5 inline-flex h-6 shrink-0 items-center rounded-full px-2 text-[10px] font-bold uppercase", kindTone[th.kind])}>{t(`kinds.${th.kind}`)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-sm", th.unread ? "font-bold" : "font-semibold")}>{th.counterpart}</span>
                    <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">{relativeTime(th.lastAt, locale)}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{th.subject}</span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <span className="truncate text-xs text-muted-foreground/90">{th.preview}</span>
                    {th.frozen ? <Lock className="size-3 shrink-0 text-danger" aria-label={t("frozen")} /> : null}
                    {staff && th.flagged ? <Flag className="size-3 shrink-0 text-warning" aria-label={t("flagged")} /> : null}
                    {th.unread ? <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-navy-900">{th.unread}</span> : null}
                  </span>
                </span>
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </aside>
  );
}
