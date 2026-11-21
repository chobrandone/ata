"use client";

import * as React from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";

/**
 * Interactive WebGL globe (cobe) with animated trade arcs from African origins to
 * world markets. Drag to rotate. Falls back to a static SVG when the user prefers
 * reduced motion, WebGL is unavailable, or the device reports low power/data saving.
 */

const ORIGINS: [number, number][] = [
  [4.05, 9.7], // Douala
  [5.6, -0.19], // Accra / Tema
  [5.32, -4.03], // Abidjan
  [-1.29, 36.82], // Nairobi
  [-6.8, 39.28], // Dar es Salaam
  [14.69, -17.44], // Dakar
  [6.45, 3.4], // Lagos
];
const MARKETS: [number, number][] = [
  [40.71, -74.0], // New York
  [51.92, 4.48], // Rotterdam
  [43.3, 5.37], // Marseille
  [25.2, 55.27], // Dubai
  [31.23, 121.47], // Shanghai
  [33.75, -84.39], // Atlanta
];
const ROUTES: [number, number][] = [
  [0, 0], [0, 2], [1, 1], [2, 5], [3, 3], [4, 4], [5, 0], [6, 1], [0, 3], [2, 2],
];

const noop = () => () => {};
let staticCache: boolean | undefined;

function shouldUseStatic(): boolean {
  if (staticCache !== undefined) return staticCache;
  staticCache = detectStatic();
  return staticCache;
}

function detectStatic(): boolean {
  if (typeof window === "undefined") return true;
  // Phones and touch tablets get the static globe: saves battery, data and main-thread time
  if (window.matchMedia("(max-width: 767px), (pointer: coarse)").matches) return true;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  if (nav.connection?.saveData) return true;
  if (nav.connection?.effectiveType && /(^|-)2g/.test(nav.connection.effectiveType)) return true;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return true;
  try {
    const c = document.createElement("canvas");
    return !(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return true;
  }
}

export function TradeGlobe({ label, className }: { label: string; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const capable = React.useSyncExternalStore(noop, () => !shouldUseStatic(), () => null);
  const mode: "pending" | "webgl" | "static" = capable === null ? "pending" : reduce || !capable ? "static" : "webgl";
  const pointer = React.useRef<{ x: number; phi: number } | null>(null);
  const drag = React.useRef(0);

  React.useEffect(() => {
    if (mode !== "webgl" || !canvasRef.current) return;
    let globe: { update: (s: Record<string, unknown>) => void; destroy: () => void } | undefined;
    let raf = 0;
    // Start with Africa (≈15°E) facing the viewer: cobe's phi = π − (lon − 90°)
    let phi = Math.PI - ((15 * Math.PI) / 180 - Math.PI / 2);
    let width = 0;
    let visible = true;
    const canvas = canvasRef.current;
    const onResize = () => (width = canvas.offsetWidth);
    onResize();
    window.addEventListener("resize", onResize);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let cancelled = false;
    // Start the WebGL globe only once the page is idle, so it never competes with first paint
    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 2500 });
      else setTimeout(cb, 1200);
    };
    idle(() => import("cobe").then(({ default: createGlobe }) => {
      if (cancelled) return;
      const dpr = Math.min(window.devicePixelRatio, 1.75);
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: width * dpr,
        height: width * dpr,
        phi,
        theta: 0.25,
        dark: 1,
        diffuse: 1.4,
        mapSamples: 10000,
        mapBrightness: 5.5,
        mapBaseBrightness: 0.04,
        baseColor: [0.09, 0.2, 0.36],
        markerColor: [0.91, 0.64, 0.24],
        glowColor: [0.18, 0.36, 0.62],
        markers: [
          ...ORIGINS.map((location) => ({ location, size: 0.05, color: [0.91, 0.64, 0.24] as [number, number, number] })),
          ...MARKETS.map((location) => ({ location, size: 0.035, color: [0.46, 0.73, 0.98] as [number, number, number] })),
        ],
        arcs: ROUTES.map(([o, m]) => ({ from: ORIGINS[o], to: MARKETS[m] })),
        arcColor: [0.46, 0.73, 0.98],
        arcWidth: 0.6,
        arcHeight: 0.3,
        markerElevation: 0.02,
        opacity: 0.92,
      });
      canvas.style.opacity = "1";
      const loop = () => {
        if (visible && globe) {
          if (!pointer.current) phi += 0.0015;
          globe.update({ phi: phi + drag.current, width: width * dpr, height: width * dpr });
        }
        raf = requestAnimationFrame(loop);
      };
      loop();
    }));

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      io.disconnect();
      globe?.destroy();
    };
  }, [mode]);

  if (mode === "static") return <StaticGlobe label={label} className={className} />;

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="block aspect-square h-auto w-full max-w-full cursor-grab touch-pan-y opacity-0 transition-opacity duration-1000 active:cursor-grabbing"
        style={{ contain: "layout paint size", width: "100%" }}
        onPointerDown={(e) => {
          pointer.current = { x: e.clientX, phi: drag.current };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerUp={() => (pointer.current = null)}
        onPointerCancel={() => (pointer.current = null)}
        onPointerMove={(e) => {
          if (pointer.current) drag.current = pointer.current.phi + (e.clientX - pointer.current.x) / 180;
        }}
      />
    </div>
  );
}

/** Static fallback: an orthographic globe sketch with dashed routes. */
export function StaticGlobe({ label, className }: { label: string; className?: string }) {
  return (
    <div className={className}>
      <svg viewBox="0 0 400 400" role="img" aria-label={label} className="h-auto w-full">
        <defs>
          <radialGradient id="sg" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#12335c" />
            <stop offset="1" stopColor="#071931" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="180" fill="url(#sg)" stroke="#76BAF9" strokeOpacity=".25" />
        {[40, 80, 120, 160].map((r) => (
          <ellipse key={r} cx="200" cy="200" rx={r} ry="180" fill="none" stroke="#76BAF9" strokeOpacity=".08" />
        ))}
        {[-120, -60, 0, 60, 120].map((y) => (
          <line key={y} x1="30" x2="370" y1={200 + y} y2={200 + y} stroke="#76BAF9" strokeOpacity=".08" />
        ))}
        {/* Abstract Africa silhouette */}
        <path d="M185 150 c20 -10 45 -8 60 5 c10 15 25 18 30 35 c-6 18 -20 30 -22 50 c-4 25 -22 40 -35 52 c-12 -10 -10 -30 -18 -45 c-6 -18 -24 -22 -26 -42 c-8 -18 -2 -42 11 -55z" fill="#76BAF9" fillOpacity=".22" />
        {[
          "M215 225 Q 150 120 90 140",
          "M215 225 Q 230 110 215 95",
          "M245 230 Q 300 150 330 165",
          "M200 205 Q 120 90 70 120",
        ].map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#76BAF9" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
        ))}
        {[[215, 225], [245, 230], [200, 205]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill="#E8A33D" />
        ))}
        {[[90, 140], [215, 95], [330, 165], [70, 120]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4" fill="#76BAF9" />
        ))}
      </svg>
    </div>
  );
}
