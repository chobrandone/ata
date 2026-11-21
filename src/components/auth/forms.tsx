"use client";

import * as React from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "motion/react";
import { Loader2, LogIn } from "lucide-react";
import { demoLoginAction, loginAction, signupAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/primitives";
import { COUNTRY_NAMES, cn } from "@/lib/utils";

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" aria-hidden><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" /></svg>
);

export function GoogleButton() {
  const t = useTranslations("auth");
  const enabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return (
    <div>
      <Button type="button" variant="outline" className="w-full" disabled={!enabled} aria-describedby={!enabled ? "google-help" : undefined}>
        <GoogleIcon /> {t("google")}
      </Button>
      {!enabled ? <p id="google-help" className="mt-1.5 text-center text-xs text-muted-foreground">{t("googleUnavailable")}</p> : null}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [state, action, pending] = React.useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label={t("email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t("password")} htmlFor="password" error={state?.error === "invalid" ? t("invalid") : undefined}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={state?.error ? true : undefined} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <LogIn aria-hidden />} {tc("login")}
      </Button>
    </form>
  );
}

const ROLES = ["supplier", "local_buyer", "international_buyer", "trainee", "financier", "service_provider"] as const;

export function SignupForm({ defaultRole, plan, compact = false }: { defaultRole?: string; plan?: string; compact?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const [state, action, pending] = React.useActionState(signupAction, null);
  const err = (f: string) => (state?.field === f ? (state.error === "exists" ? t("auth.exists") : t("common.required")) : undefined);
  const initialRoles = new Set<string>(defaultRole ? [defaultRole] : plan?.startsWith("buyer_international") ? ["international_buyer"] : plan?.startsWith("buyer") ? ["local_buyer"] : plan?.startsWith("supplier") ? ["supplier"] : plan === "financier" ? ["financier"] : plan === "service_provider" ? ["service_provider"] : []);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="plan" value={plan ?? ""} />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("auth.roles")}</legend>
        <div className={cn("grid gap-2", compact ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
          {ROLES.map((r) => (
            <label key={r} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <Checkbox name="roles" value={r} defaultChecked={initialRoles.has(r)} />
              {t(`roles.${r}`)}
            </label>
          ))}
        </div>
        {state?.field === "roles" ? <p role="alert" className="mt-1.5 text-sm text-danger">{t("common.required")}</p> : null}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("auth.fullName")} htmlFor="fullName" error={err("fullName")}><Input id="fullName" name="fullName" autoComplete="name" required /></Field>
        <Field label={t("auth.company")} htmlFor="company" error={err("company")}><Input id="company" name="company" autoComplete="organization" required /></Field>
        <Field label={t("auth.email")} htmlFor="su-email" error={err("email")}><Input id="su-email" name="email" type="email" autoComplete="email" required /></Field>
        <Field label={t("auth.country")} htmlFor="country">
          <Select id="country" name="country" defaultValue="CM">
            {Object.entries(COUNTRY_NAMES).map(([code, n]) => <option key={code} value={code}>{n[locale === "fr" ? "fr" : "en"]}</option>)}
          </Select>
        </Field>
      </div>
      <Field label={t("auth.password")} htmlFor="su-password" hint="8+" error={err("password")}><Input id="su-password" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      <label className="flex items-start gap-3 text-sm">
        <Checkbox name="accept" required className="mt-0.5" />
        <span>{t("auth.acceptRules")} · <Link href="/legal/membership-rules" className="font-semibold text-primary hover:underline">{t("legal.rules")}</Link></span>
      </label>
      {state?.field === "accept" ? <p role="alert" className="text-sm text-danger">{t("common.required")}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null} {t("common.joinNow")}
      </Button>
    </form>
  );
}

export function DemoAccounts({ accounts }: { accounts: { id: string; label: string; role: string }[] }) {
  const t = useTranslations("auth");
  const [pending, start] = React.useTransition();
  return (
    <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
      <p className="text-sm font-bold">{t("demoTitle")}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{t("demoSub")}</p>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {accounts.map((a, i) => (
          <motion.li key={a.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}>
            <button
              type="button"
              disabled={pending}
              data-testid={`demo-${a.id}`}
              onClick={() => start(() => demoLoginAction(a.id))}
              className="flex w-full cursor-pointer flex-col rounded-xl border border-border bg-surface px-3 py-2 text-left text-xs transition-colors hover:border-primary/50 disabled:opacity-60"
            >
              <span className="font-semibold text-foreground">{a.label}</span>
              <span className="text-muted-foreground">{a.role}</span>
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
