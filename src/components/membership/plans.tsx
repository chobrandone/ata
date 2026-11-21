"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "motion/react";
import { Check, Minus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatMoney } from "@/lib/utils";
import type { Plan } from "@/lib/domain/types";

type Cur = "XAF" | "USD" | "EUR";

export const PLAN_FEATURES: Record<string, string[]> = {
  visitor: ["browse", "resources"],
  registered: ["browse", "resources", "dashboard"],
  supplier_basic: ["browse", "resources", "dashboard", "messaging", "rfq", "storefront"],
  supplier_premium: ["browse", "resources", "dashboard", "messaging", "rfq", "storefront", "featured", "dealRoom"],
  buyer_standard: ["browse", "resources", "dashboard", "fullProfiles", "messaging", "rfq"],
  buyer_international: ["browse", "resources", "dashboard", "fullProfiles", "messaging", "rfq", "reports", "dealRoom", "tradeOfficer"],
  financier: ["browse", "resources", "dashboard", "messaging", "mandate", "dealRoom"],
  service_provider: ["browse", "resources", "dashboard", "messaging", "services"],
};
const ALL = ["browse", "resources", "dashboard", "fullProfiles", "messaging", "rfq", "storefront", "featured", "reports", "dealRoom", "mandate", "services", "tradeOfficer"];

const AUDIENCE: Record<string, string[]> = {
  all: [],
  buyer: ["buyer_standard", "buyer_international"],
  supplier: ["supplier_basic", "supplier_premium"],
  financier: ["financier"],
  provider: ["service_provider"],
};

export function PlanCards({ plans, initialAudience }: { plans: Plan[]; initialAudience?: string }) {
  const t = useTranslations("membership");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [cur, setCur] = React.useState<Cur>(locale === "fr" ? "XAF" : "USD");
  const [aud, setAud] = React.useState(initialAudience && AUDIENCE[initialAudience] ? initialAudience : "all");
  const shown = aud === "all" ? plans : plans.filter((p) => AUDIENCE[aud].includes(p.id));

  const price = (p: Plan) => {
    if (p.period === "free") return tc("free");
    const v = cur === "XAF" ? p.priceXaf : cur === "USD" ? p.priceUsd : p.priceEur;
    return formatMoney(v, cur, locale) ?? tc("priceTbc");
  };

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label={t("compare")} className="flex flex-wrap gap-1 rounded-full bg-muted p-1">
          {Object.keys(AUDIENCE).map((a) => (
            <button key={a} role="tab" aria-selected={aud === a} type="button" onClick={() => setAud(a)} className={cn("relative cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors", aud === a ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {aud === a ? <motion.span layoutId="aud-pill" className="absolute inset-0 rounded-full bg-surface shadow-soft" transition={{ type: "spring", stiffness: 400, damping: 32 }} /> : null}
              <span className="relative">{t(`audiences.${a}`)}</span>
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label={t("currency")} className="flex gap-1 rounded-full bg-muted p-1 text-sm font-bold">
          {(["XAF", "USD", "EUR"] as Cur[]).map((c) => (
            <button key={c} role="radio" aria-checked={cur === c} type="button" onClick={() => setCur(c)} className={cn("cursor-pointer rounded-full px-3 py-1.5 transition-colors", cur === c ? "bg-surface shadow-soft" : "text-muted-foreground")}>{c}</button>
          ))}
        </div>
      </div>
      <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {shown.map((p) => {
            const [name, desc] = t.raw(`plans.${p.id}`) as string[];
            return (
              <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
                <div className={cn("relative flex h-full flex-col rounded-2xl border bg-surface p-6 transition-shadow hover:shadow-lift", p.featured ? "border-primary shadow-lift" : "border-border")}>
                  {p.featured ? <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-bold text-navy-900"><Sparkles className="size-3" aria-hidden />{t("popular")}</span> : null}
                  <h3 className="font-display text-lg font-bold">{name}</h3>
                  <p className="mt-1 min-h-10 text-sm text-muted-foreground">{desc}</p>
                  <AnimatePresence mode="wait">
                    <motion.p key={cur} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="mt-5 font-display text-2xl font-extrabold">
                      {price(p)}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-xs text-muted-foreground">{p.period === "free" ? " " : tc("perYear")}</p>
                  <ul className="mt-5 flex-1 space-y-2 text-sm">
                    {PLAN_FEATURES[p.id].map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{t(`features.${f}`)}</li>)}
                  </ul>
                  <Button asChild className="mt-6 w-full" variant={p.featured ? "primary" : "outline"}>
                    <Link href={p.id === "visitor" ? "/marketplace" : `/signup?plan=${p.id}`}>{t("choose")}</Link>
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function ComparisonTable({ plans }: { plans: Plan[] }) {
  const t = useTranslations("membership");
  const cols = plans.filter((p) => p.id !== "visitor" && p.id !== "registered");
  return (
    <div className="relative overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[820px] text-sm">
        <caption className="sr-only">{t("compare")}</caption>
        <thead className="sticky top-0 bg-surface-2">
          <tr>
            <th scope="col" className="p-4 text-left font-semibold text-muted-foreground">{t("compare")}</th>
            {cols.map((p) => <th key={p.id} scope="col" className="p-4 text-center font-display font-bold">{(t.raw(`plans.${p.id}`) as string[])[0]}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {ALL.map((f, r) => (
            <motion.tr key={f} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: r * 0.03, duration: 0.25 }} className="hover:bg-muted/40">
              <th scope="row" className="p-4 text-left font-medium">{t(`features.${f}`)}</th>
              {cols.map((p) => (
                <td key={p.id} className="p-4 text-center">
                  {PLAN_FEATURES[p.id].includes(f) ? (
                    <motion.span initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 420, damping: 20, delay: r * 0.03 + 0.1 }} className="inline-flex size-6 items-center justify-center rounded-full bg-success-soft text-success-foreground">
                      <Check className="size-3.5" aria-label="Included" />
                    </motion.span>
                  ) : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="Not included" />}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
