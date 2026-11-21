"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Send } from "lucide-react";
import { subscribeNewsletter } from "@/app/actions/public";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

export function NewsletterForm() {
  const t = useTranslations("home.brief");
  const [state, action, pending] = React.useActionState(subscribeNewsletter, null);
  return (
    <div className="w-full max-w-md">
      {state?.ok ? (
        <p role="status" className="fade-up flex items-center gap-2 rounded-2xl bg-white/10 p-4 font-semibold text-white">
          <CheckCircle2 className="size-5 text-trade-green" aria-hidden /> {t("success")}
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="brief-email" className="sr-only">{t("placeholder")}</label>
          <Input id="brief-email" name="email" type="email" required autoComplete="email" placeholder={t("placeholder")} aria-invalid={state?.error ? true : undefined} className="h-12 border-white/20 bg-white/10 text-white placeholder:text-white/60 focus:border-sky focus:ring-sky/25" />
          <Button type="submit" variant="gold" size="lg" disabled={pending} className="h-12">
            <Send aria-hidden /> {t("cta")}
          </Button>
        </form>
      )}
      <p className="mt-3 text-xs text-white/60">{t("consent")}</p>
    </div>
  );
}
