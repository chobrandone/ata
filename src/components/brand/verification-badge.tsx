import { BadgeCheck, CircleDashed, PauseCircle, ShieldCheck, Award } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { cn, formatDate } from "@/lib/utils";
import type { VerificationLevel } from "@/lib/domain/types";

const tone: Record<VerificationLevel, string> = {
  1: "bg-muted text-muted-foreground",
  2: "bg-primary/10 text-primary",
  3: "bg-success-soft text-success-foreground",
  4: "bg-gold text-navy-900",
};
const Icon = { 1: CircleDashed, 2: ShieldCheck, 3: BadgeCheck, 4: Award } as const;

export async function VerificationBadge({ level, checkedAt, paused, showDate = false, className }: { level: VerificationLevel; checkedAt?: string; paused?: boolean; showDate?: boolean; className?: string }) {
  const t = await getTranslations("levels");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const I = paused ? PauseCircle : Icon[level];
  return (
    <span className={cn("inline-flex flex-col gap-0.5", className)}>
      <span
        title={paused ? t("pausedHelp") : undefined}
        className={cn(
          "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
          paused ? "bg-warning-soft text-warning-foreground" : tone[level],
        )}
      >
        <I className="size-3.5" aria-hidden />
        <span>
          {paused ? t("paused") : `L${level} · ${t(`short.${level}`)}`}
        </span>
      </span>
      {showDate && checkedAt ? <span className="text-[11px] text-muted-foreground">{tc("lastChecked", { date: formatDate(checkedAt, locale) })}</span> : null}
    </span>
  );
}
