"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Dialog as D } from "radix-ui";
import {
  Bell, BookOpen, Building2, ClipboardList, FileClock, Gauge, Handshake, Inbox, Landmark, LayoutDashboard, LogOut, Menu,
  MessageSquare, Package, ScrollText, Settings, ShieldAlert, ShieldCheck, Store, Tags, Truck, Users, Wallet, X, Globe2, Newspaper,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitch, ThemeToggle } from "./switchers";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const ICONS = {
  Bell, BookOpen, Building2, ClipboardList, FileClock, Gauge, Handshake, Inbox, Landmark, LayoutDashboard, MessageSquare, Package, ScrollText,
  Settings, ShieldAlert, ShieldCheck, Store, Tags, Truck, Users, Wallet, Globe2, Newspaper,
};
export type IconKey = keyof typeof ICONS;
export interface ShellLink { href: string; label: string; icon: IconKey; badge?: number }
export interface ShellSection { title?: string; links: ShellLink[] }

export function AppShell({ sections, user, children, unreadNotifications, staff }: { sections: ShellSection[]; user: { name: string; company?: string; state?: string; stateLabel?: string }; children: React.ReactNode; unreadNotifications: number; staff?: boolean }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const t = useTranslations("common");
  const [open, setOpen] = React.useState(false);
  const [prevPath, setPrevPath] = React.useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  const nav = (
    <nav aria-label="Member" className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
      {sections.map((s, i) => (
        <div key={i}>
          {s.title ? <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{s.title}</p> : null}
          <ul className="space-y-0.5">
            {s.links.map((l) => {
              const I = ICONS[l.icon];
              const [base, query] = l.href.split("?");
              const active = pathname === base && (query ? search.includes(query) : !search.includes("tab="));
              return (
                <li key={l.href}>
                  <Link href={l.href} aria-current={active ? "page" : undefined} className={cn("group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors", active ? "text-white" : "text-white/65 hover:bg-white/5 hover:text-white")}>
                    {active ? <motion.span layoutId="shell-active" className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-white/10" transition={{ type: "spring", stiffness: 420, damping: 34 }} /> : null}
                    <I className="relative size-4 shrink-0" aria-hidden />
                    <span className="relative flex-1">{l.label}</span>
                    {l.badge ? <span className="relative rounded-full bg-gold px-1.5 text-[11px] font-bold text-navy-900">{l.badge}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const userBox = (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-sky to-ala font-display text-sm font-bold text-white">{user.name.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-white/55">{user.company ?? (staff ? "ALA staff" : "")}</p>
        </div>
        <form action={logoutAction}>
          <button type="submit" aria-label={t("logout")} className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button>
        </form>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="mesh-navy sticky top-0 hidden h-dvh flex-col lg:flex">
        <Link href="/" className="p-5"><Logo onDark /></Link>
        {nav}
        {userBox}
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-x-0 border-t-0 px-4 sm:px-6">
          <D.Root open={open} onOpenChange={setOpen}>
            <D.Trigger aria-label={t("openMenu")} className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-muted lg:hidden"><Menu className="size-5" /></D.Trigger>
            <AnimatePresence>
              {open ? (
                <D.Portal forceMount>
                  <D.Overlay asChild forceMount><motion.div className="fixed inset-0 z-50 bg-navy-950/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /></D.Overlay>
                  <D.Content asChild forceMount>
                    <motion.div className="mesh-navy fixed inset-y-0 left-0 z-50 flex w-[290px] flex-col" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                      <div className="flex items-center justify-between p-4">
                        <D.Title asChild><span><Logo onDark /></span></D.Title>
                        <D.Description className="sr-only">Menu</D.Description>
                        <D.Close aria-label={t("closeMenu")} className="inline-flex size-10 items-center justify-center rounded-full text-white hover:bg-white/10"><X className="size-5" /></D.Close>
                      </div>
                      {nav}
                      {userBox}
                    </motion.div>
                  </D.Content>
                </D.Portal>
              ) : null}
            </AnimatePresence>
          </D.Root>
          {user.stateLabel ? (
            <span className={cn("hidden rounded-full px-3 py-1 text-xs font-bold sm:inline-flex", user.state === "active" ? "bg-success-soft text-success-foreground" : user.state === "suspended" ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning-foreground")}>
              {user.stateLabel}
            </span>
          ) : null}
          <div className="ml-auto flex items-center gap-1.5">
            <LanguageSwitch />
            <ThemeToggle className="hover:bg-muted" />
            <Link href="/messages" aria-label={t("messages")} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-muted"><MessageSquare className="size-5" aria-hidden /></Link>
            <Link href="/notifications" aria-label={`Notifications (${unreadNotifications})`} className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-muted">
              <Bell className="size-5" aria-hidden />
              {unreadNotifications ? <span className="absolute right-1.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-navy-900">{unreadNotifications}</span> : null}
            </Link>
          </div>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
    </MotionConfig>
  );
}
