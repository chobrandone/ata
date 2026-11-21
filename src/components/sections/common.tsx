import * as React from "react";
import { Reveal, WordReveal } from "@/components/motion";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, sub, align = "left", className, onDark = false, action }: { eyebrow?: string; title: string; sub?: string; align?: "left" | "center"; className?: string; onDark?: boolean; action?: React.ReactNode }) {
  return (
    <Reveal className={cn("mb-10 flex flex-col gap-4 sm:mb-12", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className={cn("eyebrow", onDark && "!text-sky")}>{eyebrow}</p> : null}
        <h2 className={cn("mt-3 font-display text-3xl font-extrabold leading-[1.1] sm:text-4xl lg:text-[2.75rem]", onDark ? "text-white" : "text-foreground")}>{title}</h2>
        {sub ? <p className={cn("mt-4 text-base sm:text-lg", onDark ? "text-white/70" : "text-muted-foreground")}>{sub}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </Reveal>
  );
}

/** Navy hero for inner pages: gradient mesh, dotted pattern, word-by-word title. */
export function PageHero({ eyebrow, title, sub, children, className, aside }: { eyebrow: string; title: string; sub?: string; children?: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section className={cn("hero-surface mesh-navy relative overflow-hidden pb-16 pt-36 text-white sm:pb-20 sm:pt-44", className)}>
      <div aria-hidden className="pattern-dots absolute inset-0 opacity-35" />
      <div aria-hidden className="glow animate-aurora absolute -right-56 -top-56 size-[760px] [--glow:rgb(5_74_145/0.45)]" />
      <div className={cn("container-x relative", aside && "grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_1fr] [&>*]:min-w-0")}>
        <div className="max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            <WordReveal text={title} delay={0.05} />
          </h1>
          {sub ? <p className="mt-6 max-w-2xl text-lg text-white/75">{sub}</p> : null}
          {children ? <div className="mt-8 flex flex-wrap gap-3">{children}</div> : null}
        </div>
        {aside}
      </div>
    </section>
  );
}

export function Section({ children, className, id, tone = "default" }: { children: React.ReactNode; className?: string; id?: string; tone?: "default" | "surface" | "navy" }) {
  return (
    <section
      id={id}
      className={cn(
        "relative py-20 sm:py-24",
        tone === "surface" && "bg-surface",
        tone === "navy" && "mesh-navy hero-surface text-white",
        className,
      )}
    >
      <div className="container-x relative">{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
      <div className="relative mb-4">
        <span aria-hidden className="absolute inset-0 animate-[pulseRing_2.4s_ease-out_infinite] rounded-full bg-primary/20" />
        <span className="relative inline-flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary [&_svg]:size-6">{icon}</span>
      </div>
      <p className="font-display text-lg font-bold">{title}</p>
      {body ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
