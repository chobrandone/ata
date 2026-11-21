"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Dialog as D, NavigationMenu as NM } from "radix-ui";
import {
  Award, BadgeCheck, Banknote, BookOpen, Boxes, Building2, CalendarDays, ChevronDown, Circle, ClipboardCheck, FileText, Flag, Gem,
  Globe2, Headset, Info, Landmark, LayoutDashboard, LayoutGrid, Mail, MapPin, Menu, MessageSquare, MessagesSquare, Newspaper,
  PackagePlus, Search, Ship, ShieldCheck, Sparkles, TrendingUp, Truck, UserPlus, Video, Wrench, X,
} from "lucide-react";

const Icons = {
  Award, BadgeCheck, Banknote, BookOpen, Boxes, Building2, CalendarDays, Circle, ClipboardCheck, FileText, Flag, Gem, Globe2, Info,
  Landmark, LayoutGrid, Mail, MapPin, MessagesSquare, Newspaper, PackagePlus, Search, Ship, ShieldCheck, Sparkles, TrendingUp, Truck,
  UserPlus, Video, Wrench,
};
import { MAIN_NAV, type NavGroup } from "@/lib/nav";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Magnetic } from "@/components/motion";
import { LanguageSwitch, ThemeToggle } from "./switchers";
import { cn } from "@/lib/utils";

type IconName = keyof typeof Icons;
const NavIcon = ({ name, className }: { name: string; className?: string }) => {
  const I = (Icons[name as IconName] ?? Icons.Circle) as React.ComponentType<{ className?: string }>;
  return <I className={className} aria-hidden />;
};

export interface HeaderViewer {
  name: string;
  unread: number;
  dashboardHref: string;
  canChat: boolean;
}

export function SiteHeader({ viewer }: { viewer: HeaderViewer | null }) {
  const t = useTranslations();
  const pathname = usePathname();
  const [condensed, setCondensed] = React.useState(false);
  React.useEffect(() => {
    const on = () => setCondensed(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // xl: four dropdowns + "More"; 2xl: all nine dropdowns inline (Home is the logo)
  const primary = MAIN_NAV.slice(0, 5);
  const overflow = MAIN_NAV.slice(5);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* Top strip */}
      <div
        className={cn("hidden overflow-hidden bg-navy-950/80 text-white/80 transition-[max-height,opacity] duration-300 ease-[var(--ease-out)] md:block", condensed ? "max-h-0 opacity-0" : "max-h-9 opacity-100")}
      >
        <div className="container-x flex h-9 items-center justify-between text-xs">
          <nav aria-label="Audiences" className="flex items-center gap-5">
            <Link className="hover:text-white" href="/for-buyers">{t("topStrip.buyers")}</Link>
            <Link className="hover:text-white" href="/for-suppliers">{t("topStrip.suppliers")}</Link>
            <Link className="hover:text-white" href="/for-financiers">{t("topStrip.financiers")}</Link>
            <Link className="hover:text-white" href="/for-logistics">{t("topStrip.providers")}</Link>
          </nav>
          <div className="flex items-center gap-4">
            <LanguageSwitch onDark />
            <Link href="/contact" className="inline-flex items-center gap-1.5 hover:text-white">
              <Headset className="size-3.5" aria-hidden /> {t("topStrip.support")}
            </Link>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div
        className={cn(
          "transition-[background-color,box-shadow,border-color] duration-300",
          condensed ? "glass border-x-0 border-t-0 shadow-soft" : "border-b border-white/10 bg-transparent",
        )}
      >
        <div className={cn("container-x flex items-center gap-3 transition-[height] duration-300", condensed ? "h-16" : "h-[72px]")}>
          <Link href="/" aria-label={t("nav.home")} className="shrink-0 rounded-lg">
            <Logo onDark={!condensed} className="[&_.font-display]:transition-colors" />
          </Link>

          <NM.Root className="relative ml-2 hidden flex-1 lg:block" delayDuration={80}>
            <NM.List className="flex items-center gap-0.5">
              {primary.slice(1).map((g) => (
                <MenuGroup key={g.key} group={g} onDark={!condensed} active={pathname.startsWith(g.href) && g.href !== "/"} />
              ))}
                <NM.Item className="relative min-[1760px]:hidden">
                  <MenuTrigger label={t("nav.more")} onDark={!condensed} />
                  <NM.Content className="absolute left-0 top-full pt-3">
                    <MenuPanel>
                      <div className="grid w-[min(92vw,640px)] grid-cols-2 gap-1">
                        {overflow.map((g) => (
                          <Link key={g.key} href={g.href} className="rounded-xl p-3 hover:bg-muted">
                            <span className="font-semibold">{t(`nav.${g.key}`)}</span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {g.items.map((i) => t.raw(`nav.items.${i.key}`)[0]).join(" · ")}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </MenuPanel>
                  </NM.Content>
                </NM.Item>
              {overflow.map((g) => (
                <MenuGroup key={g.key} group={g} onDark={!condensed} className="hidden min-[1760px]:block" active={pathname.startsWith(g.href)} />
              ))}
            </NM.List>
          </NM.Root>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <Link
              href={viewer ? "/messages" : "/membership?audience=buyer"}
              aria-label={viewer ? `${t("common.messages")}: ${t("common.unread", { count: viewer.unread })}` : t("gate.subscribeToChat")}
              className={cn("relative inline-flex size-10 items-center justify-center rounded-full transition-colors", condensed ? "hover:bg-muted" : "text-white hover:bg-white/10")}
            >
              <MessageSquare className="size-5" aria-hidden />
              {viewer && viewer.unread > 0 ? (
                <span key={viewer.unread} className="pop-in absolute -right-0.5 -top-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy-900 ring-2 ring-[var(--background)]">
                  {viewer.unread}
                </span>
              ) : null}
            </Link>
            <ThemeToggle className={cn("hidden sm:inline-flex", !condensed && "text-white")} />
            {viewer ? (
              <Button asChild size="sm" variant={condensed ? "outline" : "glass"} className="hidden sm:inline-flex">
                <Link href={viewer.dashboardHref}><LayoutDashboard /> {t("common.dashboard")}</Link>
              </Button>
            ) : (
              <>
                <Link href="/login" className={cn("hidden px-2 text-sm font-semibold sm:inline", condensed ? "hover:text-primary" : "text-white hover:text-sky")}>
                  {t("common.login")}
                </Link>
                <Magnetic className="hidden sm:inline-block">
                  <Button asChild size="sm" variant="gold">
                    <Link href="/signup">{t("common.joinNow")}</Link>
                  </Button>
                </Magnetic>
              </>
            )}
            <MobileMenu viewer={viewer} onDark={!condensed} />
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuTrigger({ label, onDark, active }: { label: string; onDark: boolean; active?: boolean }) {
  return (
    <NM.Trigger
      className={cn(
        "group inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13.5px] font-semibold transition-colors duration-200 min-[1760px]:px-2",
        onDark ? "text-white/85 hover:bg-white/10 hover:text-white data-[state=open]:bg-white/10" : "text-foreground/80 hover:bg-muted hover:text-foreground data-[state=open]:bg-muted",
        active && (onDark ? "text-white" : "text-primary"),
      )}
    >
      {label}
      <ChevronDown className="size-3.5 opacity-70 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
    </NM.Trigger>
  );
}

function MenuPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="menu-panel rounded-2xl border border-border bg-surface p-2 text-foreground shadow-lift">{children}</div>
  );
}

function MenuGroup({ group, onDark, className, active }: { group: NavGroup; onDark: boolean; className?: string; active?: boolean }) {
  const t = useTranslations("nav");
  return (
    <NM.Item className={cn("relative", className)}>
      <MenuTrigger label={t(group.key)} onDark={onDark} active={active} />
      <NM.Content className="absolute left-0 top-full pt-3">
        <MenuPanel>
          <ul className={cn("grid gap-1", group.items.length > 4 ? "w-[min(92vw,580px)] grid-cols-2" : "w-[320px]")}>
            {group.items.map((item, i) => {
              const [title, desc] = t.raw(`items.${item.key}`) as [string, string];
              return (
                <li key={item.key} className="fade-up" style={{ animationDelay: `${30 * i}ms`, animationFillMode: "both" }}>
                  <NM.Link asChild>
                    <Link href={item.href} className="group/item flex gap-3 rounded-xl p-3 transition-colors hover:bg-muted focus-visible:bg-muted">
                      <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover/item:bg-primary group-hover/item:text-primary-foreground">
                        <NavIcon name={item.icon} className="size-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{title}</span>
                        <span className="block text-xs text-muted-foreground">{desc}</span>
                      </span>
                    </Link>
                  </NM.Link>
                </li>
              );
            })}
          </ul>
        </MenuPanel>
      </NM.Content>
    </NM.Item>
  );
}

function MobileMenu({ viewer, onDark }: { viewer: HeaderViewer | null; onDark: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const pathname = usePathname();
  const [prevPath, setPrevPath] = React.useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }
  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Trigger aria-label={t("common.openMenu")} className={cn("inline-flex size-10 cursor-pointer items-center justify-center rounded-full lg:hidden", onDark ? "text-white hover:bg-white/10" : "hover:bg-muted")}>
        <Menu className="size-5" />
      </D.Trigger>
      <D.Portal>
            <D.Overlay className="overlay fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm" />
            <D.Content className="drawer-right fixed inset-y-0 right-0 z-50 flex w-[min(100vw,400px)] flex-col bg-surface shadow-lift">
                <div className="flex items-center justify-between border-b border-border p-4">
                  <D.Title asChild><span><Logo /></span></D.Title>
                  <D.Description className="sr-only">{t("common.openMenu")}</D.Description>
                  <D.Close aria-label={t("common.closeMenu")} className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-muted">
                    <X className="size-5" />
                  </D.Close>
                </div>
                <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
                  <ul>
                    {MAIN_NAV.map((g) => (
                      <li key={g.key} className="border-b border-border/60 last:border-0">
                        {g.items.length ? (
                          <>
                            <button
                              type="button"
                              aria-expanded={expanded === g.key}
                              onClick={() => setExpanded(expanded === g.key ? null : g.key)}
                              className="flex min-h-12 w-full cursor-pointer items-center justify-between px-2 text-left font-semibold"
                            >
                              {t(`nav.${g.key}`)}
                              <ChevronDown className={cn("size-4 transition-transform duration-200", expanded === g.key && "rotate-180")} />
                            </button>
                              {expanded === g.key ? (
                                <ul className="fade-up overflow-hidden pb-2">
                                  {g.items.map((i) => (
                                    <li key={i.key}>
                                      <Link href={i.href} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                                        <NavIcon name={i.icon} className="size-4 text-primary" />
                                        {(t.raw(`nav.items.${i.key}`) as string[])[0]}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                          </>
                        ) : (
                          <Link href={g.href} className="flex min-h-12 items-center px-2 font-semibold">{t(`nav.${g.key}`)}</Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="space-y-3 border-t border-border p-4">
                  <div className="flex items-center justify-between">
                    <LanguageSwitch />
                    <ThemeToggle className="text-foreground hover:bg-muted" />
                  </div>
                  {viewer ? (
                    <Button asChild className="w-full"><Link href={viewer.dashboardHref}>{t("common.dashboard")}</Link></Button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button asChild variant="outline"><Link href="/login">{t("common.login")}</Link></Button>
                      <Button asChild variant="gold"><Link href="/signup">{t("common.joinNow")}</Link></Button>
                    </div>
                  )}
                </div>
            </D.Content>
          </D.Portal>
    </D.Root>
  );
}
