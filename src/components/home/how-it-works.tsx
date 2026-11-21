import { BadgeCheck, GraduationCap, Rocket, UserPlus } from "lucide-react";

const icons = [UserPlus, BadgeCheck, GraduationCap, Rocket];

/**
 * Scroll-driven journey: the rail fills as the reader scrolls (CSS scroll-driven
 * animation where supported, full rail otherwise) and each step reveals in turn.
 */
export function HowItWorksTimeline({ steps }: { steps: [string, string][] }) {
  return (
    <ol className="relative mx-auto max-w-3xl">
      <div aria-hidden className="absolute bottom-6 left-[27px] top-6 w-0.5 bg-border sm:left-1/2 sm:-translate-x-1/2" />
      <div aria-hidden className="rail-fill absolute bottom-6 left-[27px] top-6 w-0.5 bg-gradient-to-b from-primary via-sky to-trade-green sm:left-1/2 sm:-translate-x-1/2" />
      {steps.map(([title, body], i) => {
        const Icon = icons[i];
        const right = i % 2 === 1;
        return (
          <li key={title} data-reveal="" className="relative grid grid-cols-[56px_1fr] gap-5 pb-12 last:pb-0 sm:grid-cols-[1fr_56px_1fr] sm:gap-8">
            <div className={`hidden sm:block ${right ? "" : "text-right"}`}>{!right ? <StepBody n={i + 1} title={title} body={body} /> : null}</div>
            <div className="relative z-10 flex size-14 items-center justify-center rounded-2xl border border-border bg-surface shadow-soft">
              <Icon className="size-6 text-primary" aria-hidden />
            </div>
            <div className="sm:hidden"><StepBody n={i + 1} title={title} body={body} /></div>
            <div className="hidden sm:block">{right ? <StepBody n={i + 1} title={title} body={body} /> : null}</div>
          </li>
        );
      })}
    </ol>
  );
}

function StepBody({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="pt-1">
      <span className="font-display text-sm font-extrabold text-primary">0{n}</span>
      <h3 className="mt-1 font-display text-xl font-bold">{title}</h3>
      <p className="mt-2 text-muted-foreground">{body}</p>
    </div>
  );
}
