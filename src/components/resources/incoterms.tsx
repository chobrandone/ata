"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const STAGES = ["Seller warehouse", "Export customs", "Port of loading", "Main carriage", "Port of discharge", "Import customs", "Buyer premises"];
const STAGES_FR = ["Entrepôt vendeur", "Douane export", "Port d'embarquement", "Transport principal", "Port de déchargement", "Douane import", "Locaux acheteur"];
/** Index of the stage where risk passes to the buyer, and who pays main carriage. */
const TERMS: Record<string, { risk: number; carriage: "seller" | "buyer"; insurance?: boolean; en: string; fr: string }> = {
  EXW: { risk: 0, carriage: "buyer", en: "Buyer collects at your premises and handles everything.", fr: "L'acheteur enlève chez vous et gère tout." },
  FCA: { risk: 1, carriage: "buyer", en: "You clear export and hand over to the buyer's carrier.", fr: "Vous dédouanez à l'export et remettez au transporteur de l'acheteur." },
  FOB: { risk: 2, carriage: "buyer", en: "Risk passes once goods are on board the vessel.", fr: "Le risque passe une fois la marchandise à bord." },
  CFR: { risk: 2, carriage: "seller", en: "You pay freight; risk still passes on board.", fr: "Vous payez le fret ; le risque passe à bord." },
  CIF: { risk: 2, carriage: "seller", insurance: true, en: "As CFR, plus you insure the cargo for the buyer.", fr: "Comme CFR, plus vous assurez la marchandise." },
  DAP: { risk: 5, carriage: "seller", en: "You deliver to the destination; buyer clears import.", fr: "Vous livrez à destination ; l'acheteur dédouane à l'import." },
  DDP: { risk: 6, carriage: "seller", en: "You deliver duty paid. Highest seller risk.", fr: "Vous livrez droits acquittés. Risque vendeur maximal." },
};

export function IncotermsPicker() {
  const t = useTranslations("resources");
  const locale = useLocale();
  const [term, setTerm] = React.useState("FOB");
  const info = TERMS[term];
  const stages = locale === "fr" ? STAGES_FR : STAGES;
  return (
    <div className="rounded-3xl border border-border bg-surface p-6 shadow-soft sm:p-8">
      <h3 className="font-display text-xl font-bold">{t("incoterms")}</h3>
      <div role="radiogroup" aria-label={t("incoterms")} className="mt-4 flex flex-wrap gap-2">
        {Object.keys(TERMS).map((k) => (
          <button key={k} role="radio" aria-checked={term === k} type="button" onClick={() => setTerm(k)} className={cn("h-10 min-w-16 cursor-pointer rounded-full border px-4 font-mono text-sm font-bold transition-colors", term === k ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/40")}>
            {k}
          </button>
        ))}
      </div>
      <ol className="mt-8 grid grid-cols-7 gap-1" aria-label={term}>
        {stages.map((s, i) => (
          <li key={s} className="relative">
            <motion.div layout className={cn("h-2 rounded-full", i <= info.risk ? "bg-primary" : "bg-trade-green")} />
            <p className="mt-2 hidden text-[11px] leading-tight text-muted-foreground sm:block">{s}</p>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> {locale === "fr" ? "Risque vendeur" : "Seller risk"}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-trade-green" /> {locale === "fr" ? "Risque acheteur" : "Buyer risk"}</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={term} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-5 text-muted-foreground" aria-live="polite">
          <strong className="font-mono text-foreground">{term}</strong> · {locale === "fr" ? info.fr : info.en}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
