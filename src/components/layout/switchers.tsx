"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { setLocaleAction } from "@/app/actions/preferences";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, start] = React.useTransition();
  return (
    <div role="group" aria-label={t("language")} className={cn("inline-flex items-center rounded-full p-0.5 text-xs font-bold", onDark ? "bg-white/10" : "bg-muted", pending && "opacity-60", className)}>
      {(["en", "fr"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          aria-label={l === "en" ? "English" : "Français"}
          onClick={() => start(async () => { await setLocaleAction(l); router.refresh(); })}
          className={cn(
            "min-w-9 cursor-pointer rounded-full px-2.5 py-1 uppercase transition-colors duration-200",
            locale === l
              ? onDark ? "bg-white text-navy-900" : "bg-surface text-foreground shadow-soft"
              : onDark ? "text-white/70 hover:text-white" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const noop = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("common");
  const mounted = React.useSyncExternalStore(noop, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={`${t("theme")}: ${dark ? t("dark") : t("light")}`}
      className={cn("inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-current hover:bg-white/10", className)}
    >
      {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
    </button>
  );
}
