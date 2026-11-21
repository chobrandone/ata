"use client";

import * as React from "react";
import { Accordion as A, Dialog as D, Tabs as T, Tooltip as TT } from "radix-ui";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Dialog ───────── */
export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({ className, children, title, description, side, ...p }: React.ComponentProps<typeof D.Content> & { title: string; description?: string; side?: "right" }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm data-[state=open]:animate-[fadeIn_200ms_ease-out]" />
      <D.Content
        className={cn(
          "fixed z-50 bg-surface shadow-lift focus:outline-none",
          side === "right"
            ? "inset-y-0 right-0 h-full w-[min(92vw,420px)] overflow-y-auto border-l border-border p-6 data-[state=open]:animate-[slideIn_300ms_var(--ease-out)]"
            : "left-1/2 top-1/2 max-h-[88vh] w-[min(94vw,560px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border p-6 data-[state=open]:animate-[popIn_250ms_var(--ease-out)]",
          className,
        )}
        {...p}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <D.Title className="font-display text-xl font-bold">{title}</D.Title>
            {description ? <D.Description className="mt-1 text-sm text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
          </div>
          <D.Close className="-m-2 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close">
            <X className="size-5" />
          </D.Close>
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}

/* ───────── Tabs ───────── */
export const Tabs = T.Root;
export function TabsList({ className, ...p }: React.ComponentProps<typeof T.List>) {
  return <T.List className={cn("inline-flex flex-wrap gap-1 rounded-full bg-muted p-1", className)} {...p} />;
}
export function TabsTrigger({ className, ...p }: React.ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-soft",
        className,
      )}
      {...p}
    />
  );
}
export function TabsContent({ className, ...p }: React.ComponentProps<typeof T.Content>) {
  return <T.Content className={cn("mt-6 focus-visible:outline-none data-[state=active]:animate-[fadeUp_300ms_var(--ease-out)]", className)} {...p} />;
}

/* ───────── Accordion ───────── */
export function Accordion({ items, className }: { items: [string, string][]; className?: string }) {
  return (
    <A.Root type="single" collapsible className={cn("divide-y divide-border rounded-2xl border border-border bg-surface", className)}>
      {items.map(([q, a], i) => (
        <A.Item key={i} value={`i${i}`}>
          <A.Header>
            <A.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-semibold hover:text-primary">
              {q}
              <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-data-[state=open]:rotate-180" />
            </A.Trigger>
          </A.Header>
          <A.Content className="overflow-hidden text-muted-foreground data-[state=closed]:animate-[collapse_220ms_var(--ease-out)] data-[state=open]:animate-[expand_260ms_var(--ease-out)]">
            <p className="px-5 pb-5">{a}</p>
          </A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}

/* ───────── Tooltip ───────── */
export function Tooltip({ content, children }: { content: React.ReactNode; children: React.ReactNode }) {
  return (
    <TT.Provider delayDuration={200}>
      <TT.Root>
        <TT.Trigger asChild>{children}</TT.Trigger>
        <TT.Portal>
          <TT.Content sideOffset={6} className="z-50 max-w-64 rounded-lg bg-navy-900 px-3 py-2 text-xs text-white shadow-lift data-[state=delayed-open]:animate-[fadeUp_160ms_var(--ease-out)]">
            {content}
            <TT.Arrow className="fill-navy-900" />
          </TT.Content>
        </TT.Portal>
      </TT.Root>
    </TT.Provider>
  );
}
