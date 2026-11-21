import { cn } from "@/lib/utils";

/** Original ATA Trade Hub mark: a stylised "A" formed by two converging trade routes meeting at a hub. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#76BAF9" />
          <stop offset="1" stopColor="#054A91" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#071931" />
      <path d="M9 31 L20 9 L31 31" fill="none" stroke="url(#lm-g)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 23.5 C18 20, 22 20, 26.5 23.5" fill="none" stroke="#E8A33D" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="20" cy="9" r="2.6" fill="#249960" />
    </svg>
  );
}

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-[17px] font-extrabold tracking-tight", onDark ? "text-white" : "text-foreground")}>
          ATA <span className={onDark ? "text-sky" : "text-primary"}>Trade Hub</span>
        </span>
        <span className={cn("mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]", onDark ? "text-white/60" : "text-muted-foreground")}>Africa Trade Accelerator</span>
      </span>
    </span>
  );
}
