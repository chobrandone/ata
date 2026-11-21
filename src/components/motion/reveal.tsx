import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll reveals without per-element JavaScript. Elements carry `data-reveal`;
 * one shared IntersectionObserver (RevealObserver) marks them `data-shown`.
 * CSS (globals.css) hides them only when JS is running (`html.js`), so content
 * is always visible to crawlers and no-JS users, and reduced motion gets a fade.
 */
type Tag = "div" | "section" | "li" | "ul" | "ol";

export function Reveal({ children, className, delay = 0, as = "div" }: { children: React.ReactNode; className?: string; delay?: number; as?: Tag }) {
  const Comp = as;
  return (
    <Comp data-reveal="" className={className} style={delay ? ({ "--reveal-delay": `${delay}s` } as React.CSSProperties) : undefined}>
      {children}
    </Comp>
  );
}

/** Children reveal one after another (CSS nth-child delays). */
export function Stagger({ children, className, as = "div" }: { children: React.ReactNode; className?: string; each?: number; delay?: number; as?: Tag }) {
  const Comp = as;
  return <Comp data-stagger="" className={className}>{children}</Comp>;
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div data-reveal="" className={cn(className)}>{children}</div>;
}

/**
 * Word-by-word headline reveal, pure CSS: it paints on the first frame (good LCP),
 * needs no JavaScript, and collapses to an instant fade under reduced motion.
 * The full sentence stays in the DOM for screen readers.
 */
export function WordReveal({ text, className, wordClassName, delay = 0.1 }: { text: string; className?: string; wordClassName?: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <span key={i} className="-mb-[0.1em] inline-block overflow-hidden pb-[0.18em] align-bottom">
            <span className={cn("word-in inline-block", wordClassName)} style={{ animationDelay: `${delay + i * 0.07}s` }}>
              {w}
              {i < words.length - 1 ? " " : ""}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

/** Infinite marquee (pure CSS, pauses on hover; static under reduced motion). */
export function Marquee({ children, className, duration = 40, reverse = false }: { children: React.ReactNode; className?: string; duration?: number; reverse?: boolean }) {
  return (
    <div className={cn("group relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]", className)}>
      <div
        className="animate-marquee flex w-max shrink-0 gap-4 pr-4 group-hover:[animation-play-state:paused]"
        style={{ ["--marquee-duration" as string]: `${duration}s`, animationDirection: reverse ? "reverse" : "normal" }}
      >
        {children}
        <div aria-hidden className="flex shrink-0 gap-4">{children}</div>
      </div>
    </div>
  );
}
