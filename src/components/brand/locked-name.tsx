import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Supplier name gate. Visitors get a redacted placeholder; the real name is never
 * sent to the browser unless the viewer may see it. Approved members see the name
 * animate from blur into focus (CSS; instant under reduced motion).
 */
export function LockedName({ name, lockedLabel, className }: { name: string | null; lockedLabel: string; className?: string }) {
  if (!name) {
    return (
      <span className={cn("inline-flex flex-wrap items-center gap-2", className)}>
        <span aria-hidden className="select-none blur-[6px]">Verified Supplier Co.</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-navy-900/85 px-2 py-0.5 text-[11px] font-semibold text-white">
          <Lock className="size-3" aria-hidden />
          {lockedLabel}
        </span>
      </span>
    );
  }
  return <span className={cn("unblur inline-block", className)}>{name}</span>;
}
