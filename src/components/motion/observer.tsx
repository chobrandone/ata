"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/** One IntersectionObserver for every [data-reveal] element on the page. */
export function RevealObserver() {
  const pathname = usePathname();
  React.useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => el.setAttribute("data-shown", ""));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-shown", "");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const scan = () => document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-shown])").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
  return null;
}

/**
 * Hover lift, subtle 3D tilt and cursor glow using CSS variables only
 * (no animation library, so dozens of cards stay cheap to hydrate).
 */
export function TiltCard({ children, className, glow = true }: { children: React.ReactNode; className?: string; glow?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef(0);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--tx", `${(x - 0.5) * 8}deg`);
      el.style.setProperty("--ty", `${(0.5 - y) * 8}deg`);
      el.style.setProperty("--gx", `${x * 100}%`);
      el.style.setProperty("--gy", `${y * 100}%`);
    });
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
  };
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className={`tilt-card group relative h-full ${glow ? "tilt-glow" : ""} ${className ?? ""}`}>
      {children}
    </div>
  );
}
