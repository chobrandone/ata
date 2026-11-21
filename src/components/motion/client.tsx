"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useInViewOnce, usePrefersReducedMotion } from "@/lib/hooks";

/** Counts up to a number when visible (rAF, no animation library). Server HTML holds the final value. */
export function Counter({ to, className, suffix = "" }: { to: number; className?: string; suffix?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInViewOnce(ref, "0px");
  const reduce = usePrefersReducedMotion();
  React.useEffect(() => {
    const el = ref.current;
    if (!inView || reduce || !el) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1200);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${Math.round(eased * to)}${suffix}`;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, to, suffix]);
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {to}
      {suffix}
    </span>
  );
}

/** Magnetic hover for primary CTAs: CSS transform driven by two variables (mouse only). */
export function Magnetic({ children, strength = 0.25, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (e.pointerType !== "mouse" || !el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(e.clientX - (r.left + r.width / 2)) * strength}px`);
    el.style.setProperty("--my", `${(e.clientY - (r.top + r.height / 2)) * strength}px`);
  };
  const reset = () => {
    ref.current?.style.setProperty("--mx", "0px");
    ref.current?.style.setProperty("--my", "0px");
  };
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className={cn("magnetic inline-block", className)}>
      {children}
    </div>
  );
}
