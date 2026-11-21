"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { sendEnquiry } from "@/app/actions/public";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";

export function EnquiryForm() {
  const t = useTranslations("contact.form");
  const tc = useTranslations("common");
  const [state, action, pending] = React.useActionState(sendEnquiry, null);
  const err = (f: string) => (state && !state.ok && state.error === f ? tc("required") : undefined);
  return (
    <AnimatePresence mode="wait">
      {state?.ok ? (
        <motion.div key="ok" role="status" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-10 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <p className="mt-4 font-display text-xl font-bold">{t("success")}</p>
        </motion.div>
      ) : (
        <motion.form key="f" action={action} exit={{ opacity: 0 }} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label={t("name")} htmlFor="e-name" error={err("name")}><Input id="e-name" name="name" autoComplete="name" required /></Field>
          <Field label={t("email")} htmlFor="e-email" error={err("email")}><Input id="e-email" name="email" type="email" autoComplete="email" required /></Field>
          <Field label={t("company")} htmlFor="e-company"><Input id="e-company" name="company" autoComplete="organization" /></Field>
          <Field label={t("topic")} htmlFor="e-topic">
            <Select id="e-topic" name="topic">{(t.raw("topics") as string[]).map((x) => <option key={x}>{x}</option>)}</Select>
          </Field>
          <Field label={t("message")} htmlFor="e-msg" error={err("message")} className="sm:col-span-2"><Textarea id="e-msg" name="message" required minLength={10} rows={6} /></Field>
          <Button type="submit" size="lg" disabled={pending} className="sm:col-span-2 sm:w-fit">
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} {tc("send")}
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
