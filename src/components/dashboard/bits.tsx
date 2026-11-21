import * as React from "react";
import { cn } from "@/lib/utils";
import { Counter } from "@/components/motion";

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {sub ? <p className="mt-1.5 text-muted-foreground">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "primary", icon }: { label: string; value: number | string; hint?: string; tone?: "primary" | "success" | "warning" | "gold"; icon?: React.ReactNode }) {
  const tones = { primary: "from-primary/15 text-primary", success: "from-success/15 text-success", warning: "from-warning/20 text-warning-foreground", gold: "from-gold/25 text-warning-foreground" };
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-soft">
      <div aria-hidden className={cn("absolute -right-6 -top-6 size-24 rounded-full bg-gradient-to-br to-transparent opacity-70", tones[tone])} />
      <div className="relative flex items-start justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon ? <span className={cn("[&_svg]:size-5", tones[tone].split(" ")[1])}>{icon}</span> : null}
      </div>
      <p className="relative mt-3 font-display text-3xl font-extrabold">{typeof value === "number" ? <Counter to={value} /> : value}</p>
      {hint ? <p className="relative mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-surface shadow-soft", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-display text-base font-bold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function DataTable({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty?: React.ReactNode }) {
  if (!rows.length) return <>{empty}</>;
  return (
    <div className="relative -mx-5 overflow-x-auto">
      {/* relative: keeps absolutely positioned sr-only labels inside the scroller */}
      <table className="w-full min-w-[560px] text-sm">
        <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">{head.map((h) => <th key={h} scope="col" className="px-5 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {rows.map((r, i) => <tr key={i} className="transition-colors hover:bg-muted/40">{r.map((c, j) => <td key={j} className="px-5 py-3 align-middle">{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
