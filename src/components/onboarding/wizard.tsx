"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Check, CheckCircle2, CircleDot, CreditCard, FileUp, Loader2, Smartphone, Upload } from "lucide-react";
import { choosePlanAction, payTestModeAction, saveCompanyAction, saveRolesAction, uploadDocumentAction } from "@/app/actions/member";
import { Button } from "@/components/ui/button";
import { Badge, Card, Checkbox, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { celebrate } from "@/lib/confetti";
import { cn, formatDate } from "@/lib/utils";
import type { MemberRole } from "@/lib/domain/types";

interface Props {
  company: { roles: MemberRole[]; legalName: string; city: string; description: string; monthlyCapacity: string; categories: string[]; state: string; level: number };
  membership: { planId: string; paid: boolean; approved: boolean } | null;
  plans: { id: string; audience: string; featured: boolean }[];
  docs: { id: string; kind: string; fileName: string; status: string; expiresAt?: string }[];
  tracker: boolean[];
  categories: string[];
  blocker: string | null;
}

const ROLES: MemberRole[] = ["supplier", "local_buyer", "international_buyer", "trainee", "financier", "service_provider"];

export function OnboardingWizard(p: Props) {
  const t = useTranslations();
  const router = useRouter();
  const steps = t.raw("onboarding.steps") as string[];
  const firstOpen = p.tracker.findIndex((x) => !x);
  const [step, setStep] = React.useState(firstOpen < 0 ? 4 : Math.min(firstOpen === 0 ? 0 : firstOpen, 4));
  const [pending, start] = React.useTransition();
  const [dir, setDir] = React.useState(1);
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };

  // Confetti once when approved
  React.useEffect(() => {
    if (p.membership?.approved && p.company.state === "active") {
      try {
        if (!localStorage.getItem("ata-approved-celebrated")) {
          localStorage.setItem("ata-approved-celebrated", "1");
          celebrate();
          toast.success(t("onboarding.approvedConfetti"));
        }
      } catch { /* storage unavailable */ }
    }
  }, [p.membership?.approved, p.company.state, t]);

  return (
    <div>
      {/* Stepper */}
      <ol className="mb-8 grid grid-cols-5 gap-2" aria-label={t("onboarding.title")}>
        {steps.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => go(i)} aria-current={step === i ? "step" : undefined} className="group w-full cursor-pointer text-left">
              <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                <motion.span className="block h-full rounded-full bg-gradient-to-r from-primary to-sky" initial={false} animate={{ width: p.tracker[i] || i < step ? "100%" : step === i ? "50%" : "0%" }} transition={{ duration: 0.4 }} />
              </span>
              <span className={cn("mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm", step === i ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                {p.tracker[i] ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <CircleDot className="size-4" aria-hidden />}
                <span className="hidden sm:inline">{s}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <Card className="overflow-hidden p-6 sm:p-8">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} custom={dir} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
            {step === 0 ? (
              <form onSubmit={(e) => { e.preventDefault(); const roles = new FormData(e.currentTarget).getAll("roles") as MemberRole[]; start(async () => { const r = await saveRolesAction(roles); if (r.ok) { router.refresh(); go(1); } else toast.error(r.error === "review" ? t("verify.rolesReview") : t("common.required")); }); }}>
                <h2 className="font-display text-xl font-bold">{t("auth.roles")}</h2>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {ROLES.map((r) => (
                    <label key={r} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-border p-4 font-medium transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <Checkbox name="roles" value={r} defaultChecked={p.company.roles.includes(r)} /> {t(`roles.${r}`)}
                    </label>
                  ))}
                </div>
                <Nav pending={pending} />
              </form>
            ) : step === 1 ? (
              <form onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                start(async () => {
                  const r = await saveCompanyAction({ legalName: String(f.get("legalName")), city: String(f.get("city")), description: String(f.get("description")), monthlyCapacity: String(f.get("monthlyCapacity")), categories: f.getAll("categories").map(String) });
                  if (r.ok) { router.refresh(); go(2); } else toast.error(`${t("common.required")}: ${r.error}`);
                });
              }} className="grid gap-4">
                <h2 className="font-display text-xl font-bold">{t("onboarding.company")}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t("auth.company")} htmlFor="o-ln"><Input id="o-ln" name="legalName" defaultValue={p.company.legalName} required /></Field>
                  <Field label="City" htmlFor="o-city"><Input id="o-city" name="city" defaultValue={p.company.city} required /></Field>
                  <Field label={t("common.capacity")} htmlFor="o-cap" hint="e.g. 200 MT / month"><Input id="o-cap" name="monthlyCapacity" defaultValue={p.company.monthlyCapacity} /></Field>
                </div>
                <Field label="Description" htmlFor="o-desc"><Textarea id="o-desc" name="description" defaultValue={p.company.description} /></Field>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">{t("common.category")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {p.categories.map((c) => (
                      <label key={c} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                        <input type="checkbox" name="categories" value={c} defaultChecked={p.company.categories.includes(c)} className="sr-only" />
                        {(t.raw(`categories.${c}`) as string[])[0]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Nav pending={pending} back={() => go(0)} />
              </form>
            ) : step === 2 ? (
              <PlanStep plans={p.plans} membership={p.membership} roles={p.company.roles} onNext={() => { router.refresh(); go(3); }} />
            ) : step === 3 ? (
              <DocsStep docs={p.docs} onDone={() => router.refresh()} onNext={() => go(4)} />
            ) : (
              <StatusStep tracker={p.tracker} blocker={p.blocker} state={p.company.state} level={p.company.level} />
            )}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
  );
}

function Nav({ pending, back }: { pending: boolean; back?: () => void }) {
  const t = useTranslations("common");
  return (
    <div className="mt-8 flex justify-between">
      {back ? <Button type="button" variant="ghost" onClick={back}>{t("back")}</Button> : <span />}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" aria-hidden /> : null}{t("continue")}</Button>
    </div>
  );
}

function PlanStep({ plans, membership, roles, onNext }: { plans: Props["plans"]; membership: Props["membership"]; roles: MemberRole[]; onNext: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const relevant = plans.filter((p) => roles.includes(p.audience as MemberRole) || (p.audience === "local_buyer" && roles.includes("international_buyer")) || (p.audience === "international_buyer" && roles.includes("local_buyer")));
  const [plan, setPlan] = React.useState(membership?.planId ?? relevant[0]?.id ?? plans[0].id);
  const [cur, setCur] = React.useState<"XAF" | "USD" | "EUR">(locale === "fr" ? "XAF" : "USD");
  const [paid, setPaid] = React.useState(Boolean(membership?.paid));
  const [pending, start] = React.useTransition();
  return (
    <div>
      <h2 className="font-display text-xl font-bold">{t("onboarding.plan")}</h2>
      <div role="radiogroup" className="mt-5 grid gap-2 sm:grid-cols-2">
        {(relevant.length ? relevant : plans).map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={plan === p.id} disabled={paid} onClick={() => setPlan(p.id)} className={cn("cursor-pointer rounded-xl border p-4 text-left transition-colors disabled:cursor-default", plan === p.id ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "border-border hover:border-primary/40")}>
            <span className="flex items-center justify-between font-semibold">{(t.raw(`membership.plans.${p.id}`) as string[])[0]} {plan === p.id ? <Check className="size-4 text-primary" aria-hidden /> : null}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{(t.raw(`membership.plans.${p.id}`) as string[])[1]}</span>
            <span className="mt-2 block text-sm font-semibold">{t("common.priceTbc")}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-dashed border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{t("onboarding.pay")}</p>
          <Badge tone="warning">TEST MODE</Badge>
        </div>
        <div role="radiogroup" aria-label={t("membership.currency")} className="mt-3 flex gap-2">
          {(["XAF", "USD", "EUR"] as const).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={cur === c} onClick={() => setCur(c)} disabled={paid} className={cn("cursor-pointer rounded-full border px-4 py-1.5 text-sm font-bold", cur === c ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{c}</button>
          ))}
        </div>
        <p className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
          {cur === "XAF" ? <><span className="inline-flex items-center gap-1"><Smartphone className="size-3.5" aria-hidden />MTN Mobile Money</span><span className="inline-flex items-center gap-1"><Smartphone className="size-3.5" aria-hidden />Orange Money</span></> : null}
          <span className="inline-flex items-center gap-1"><CreditCard className="size-3.5" aria-hidden />Card ({cur === "XAF" ? "CinetPay / Flutterwave" : "Stripe"})</span>
        </p>
        {paid ? (
          <p className="mt-4 flex items-center gap-2 font-semibold text-success" data-testid="paid"><CheckCircle2 className="size-5" aria-hidden />{t("onboarding.tracker.2")} · {t("gate.blockers.awaiting_approval")}</p>
        ) : (
          <Button className="mt-4" disabled={pending} data-testid="pay-test" onClick={() => start(async () => {
            const a = await choosePlanAction(plan);
            if (!a.ok) { toast.error(a.error); return; }
            const r = await payTestModeAction(cur);
            if (r.ok) { setPaid(true); toast.success(`${r.provider} · test payment recorded`); onNext(); } else toast.error(r.error);
          })}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <CreditCard aria-hidden />} {t("onboarding.pay")}
          </Button>
        )}
      </div>
      {paid ? <div className="mt-6 flex justify-end"><Button onClick={onNext}>{t("common.continue")}</Button></div> : null}
    </div>
  );
}

function DocsStep({ docs, onDone, onNext }: { docs: Props["docs"]; onDone: () => void; onNext: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const [pending, start] = React.useTransition();
  const [drag, setDrag] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const kinds = t.raw("onboarding.docKinds") as Record<string, string>;
  return (
    <div>
      <h2 className="font-display text-xl font-bold">{t("onboarding.docs")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("onboarding.docsHelp")}</p>
      <form ref={formRef} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => { const r = await uploadDocumentAction(f); if (r.ok) { toast.success("✓"); formRef.current?.reset(); onDone(); } else toast.error(r.error); });
      }}>
        <Field label="Type" htmlFor="d-kind"><Select id="d-kind" name="kind">{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label={t("dashboard.expires", { date: "" }).replace(/\s*$/, "")} htmlFor="d-exp"><Input id="d-exp" name="expiresAt" type="date" /></Field>
        <span />
        <label
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={() => setDrag(false)}
          className={cn("relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition-colors sm:col-span-3", drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")}
        >
          <FileUp className="size-8 text-primary" aria-hidden />
          <span className="text-sm font-semibold">PDF · JPG · PNG · ≤ 10 MB</span>
          <input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" required className="absolute inset-0 cursor-pointer opacity-0" aria-label={t("onboarding.docs")} />
        </label>
        <Button type="submit" disabled={pending} className="sm:col-span-3 sm:w-fit">{pending ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />} {t("common.submit")}</Button>
      </form>
      {docs.length ? (
        <ul className="mt-6 divide-y divide-border rounded-xl border border-border">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <span className="font-semibold">{kinds[d.kind]}</span>
              <span className="text-muted-foreground">{d.fileName}</span>
              {d.expiresAt ? <span className="text-xs text-muted-foreground">{t("dashboard.expires", { date: formatDate(d.expiresAt, locale) })}</span> : null}
              <Badge className="ml-auto" tone={d.status === "accepted" ? "success" : d.status === "expired" || d.status === "rejected" ? "danger" : "warning"}>{d.status}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6 flex justify-end"><Button onClick={onNext} disabled={!docs.length}>{t("common.continue")}</Button></div>
    </div>
  );
}

function StatusStep({ tracker, blocker, state, level }: { tracker: boolean[]; blocker: string | null; state: string; level: number }) {
  const t = useTranslations();
  const items = t.raw("onboarding.tracker") as string[];
  const done = tracker.filter(Boolean).length;
  return (
    <div>
      <h2 className="font-display text-xl font-bold">{t("onboarding.statusTitle")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge tone={state === "active" ? "success" : state === "suspended" ? "danger" : "warning"}>{t(`states.${state}`)}</Badge>
        <Badge tone="primary">L{level} · {t(`levels.short.${level}`)}</Badge>
      </div>
      <div className="relative mt-8 pl-8">
        <div aria-hidden className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-border" />
        <motion.div aria-hidden className="absolute left-[11px] top-3 w-0.5 origin-top bg-gradient-to-b from-primary to-trade-green" initial={{ height: 0 }} animate={{ height: `calc(${((done - 1) / (items.length - 1)) * 100}% - 12px)` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        <ol className="space-y-6">
          {items.map((it, i) => (
            <motion.li key={it} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }} className="relative">
              <span className={cn("absolute -left-8 top-0 inline-flex size-6 items-center justify-center rounded-full ring-4 ring-surface", tracker[i] ? "bg-success text-white" : "bg-muted text-muted-foreground")}>
                {tracker[i] ? <Check className="size-3.5" aria-hidden /> : <span className="size-2 rounded-full bg-current" />}
              </span>
              <p className={cn("font-semibold", !tracker[i] && "text-muted-foreground")}>{it}</p>
            </motion.li>
          ))}
        </ol>
      </div>
      {blocker ? <p className="mt-8 rounded-xl bg-warning-soft p-4 text-sm text-warning-foreground" role="status">{blocker}</p> : null}
    </div>
  );
}
