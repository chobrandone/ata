import { Award, BadgeCheck, CircleDashed, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const meta = [
  { Icon: CircleDashed, on: "group-data-[shown]:bg-slate-400 group-data-[shown]:text-white" },
  { Icon: ShieldCheck, on: "group-data-[shown]:bg-primary group-data-[shown]:text-primary-foreground group-data-[shown]:shadow-[0_0_0_8px_rgb(5_74_145/0.15)]" },
  { Icon: BadgeCheck, on: "group-data-[shown]:bg-trade-green group-data-[shown]:text-white group-data-[shown]:shadow-[0_0_0_8px_rgb(36_153_96/0.15)]" },
  { Icon: Award, on: "group-data-[shown]:bg-gold group-data-[shown]:text-navy-900 group-data-[shown]:shadow-[0_0_0_8px_rgb(232_163_61/0.2)]" },
];

/**
 * Animated four-step verification progression. When scrolled into view (shared
 * RevealObserver), steps light up one after another and the rail fills.
 * `current` limits the lit steps to a profile's actual level.
 */
export function LevelProgression({ levels, current, className }: { levels: [string, string][]; current?: number; className?: string }) {
  const lit = current ?? 4;
  return (
    <ol data-reveal="" className={cn("group relative grid gap-4 md:grid-cols-4", className)} style={{ ["--lp-fill" as string]: lit <= 1 ? 0 : (lit - 1) / 3 }}>
      <div aria-hidden className="absolute left-7 right-7 top-7 hidden h-1 rounded-full bg-border md:block">
        <div className="lp-bar h-full rounded-full bg-gradient-to-r from-primary via-trade-green to-gold" />
      </div>
      {levels.map(([title, body], i) => {
        const { Icon, on } = meta[i];
        const active = i < lit;
        return (
          <li key={title} className="lp-step relative flex gap-4 md:block" aria-current={current === i + 1 ? "step" : undefined}>
            <span
              className={cn("lp-icon relative z-10 inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-muted-foreground", active && on)}
              style={{ transitionDelay: `${200 + i * 350}ms` }}
            >
              <Icon className="size-6" aria-hidden />
            </span>
            <div className="md:mt-5">
              <p className="font-display text-xs font-extrabold uppercase tracking-widest text-muted-foreground">Level {i + 1}</p>
              <h3 className="mt-1 font-display text-lg font-bold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
