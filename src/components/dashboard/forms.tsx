"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Bookmark, BookmarkCheck, CheckCircle2, Loader2, PackagePlus, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import {
  addProductAction, completeModuleAction, createRfqAction, saveMandateAction, sendOfferAction, sendQuoteAction, toggleSaveSupplierAction,
  requestServiceAction, updateServiceRequestAction, markNotificationsReadAction, updateSettingsAction,
} from "@/app/actions/member";
import { INSTRUMENTS } from "@/lib/domain/finance";

function useAction() {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { if (ok) toast.success(ok); after?.(); router.refresh(); } else toast.error(r.error ?? "Error");
    });
  return { pending, run };
}

export function AddProductDialog({ categories, disabled }: { categories: string[]; disabled?: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const { pending, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button disabled={disabled}><PackagePlus aria-hidden /> {t("dashboard.newProduct")}</Button></DialogTrigger>
      <DialogContent title={t("dashboard.newProduct")} description={t("levels.l2.1")}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          run(() => addProductAction({ name: f.name, categoryId: f.categoryId, description: f.description, hsCode: f.hsCode, availableVolume: f.availableVolume, moq: f.moq, certifications: f.certifications }), "✓", () => setOpen(false));
        }}>
          <Field label="Name" htmlFor="ap-name"><Input id="ap-name" name="name" required minLength={3} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("common.category")} htmlFor="ap-cat"><Select id="ap-cat" name="categoryId">{categories.map((c) => <option key={c} value={c}>{(t.raw(`categories.${c}`) as string[])[0]}</option>)}</Select></Field>
            <Field label={t("marketplace.hs")} htmlFor="ap-hs" hint="0000.00"><Input id="ap-hs" name="hsCode" required pattern="\d{4}(\.\d{2}){0,2}" /></Field>
            <Field label={t("marketplace.volume")} htmlFor="ap-vol"><Input id="ap-vol" name="availableVolume" required /></Field>
            <Field label={t("marketplace.moq")} htmlFor="ap-moq"><Input id="ap-moq" name="moq" required /></Field>
          </div>
          <Field label={t("marketplace.certs")} htmlFor="ap-cert" hint="Comma separated"><Input id="ap-cert" name="certifications" /></Field>
          <Field label="Description" htmlFor="ap-desc"><Textarea id="ap-desc" name="description" /></Field>
          <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" aria-hidden /> : null}{t("common.save")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function QuoteDialog({ rfqId, title, disabled }: { rfqId: string; title: string; disabled?: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const { pending, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" disabled={disabled}><Send aria-hidden /> {t("dashboard.sendQuote")}</Button></DialogTrigger>
      <DialogContent title={t("dashboard.sendQuote")} description={title}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          run(() => sendQuoteAction({ rfqId, unitPrice: Number(f.price || 0), currency: f.currency as "USD", incoterm: f.incoterm, leadTimeDays: Number(f.lead || 0), notes: f.notes }), "✓", () => setOpen(false));
        }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("chat.price")} htmlFor="q-price" hint={t("common.priceTbc")}><Input id="q-price" name="price" type="number" min={0} step="0.01" /></Field>
            <Field label="Currency" htmlFor="q-cur"><Select id="q-cur" name="currency"><option>USD</option><option>EUR</option><option>XAF</option></Select></Field>
            <Field label={t("chat.incoterm")} htmlFor="q-inc"><Select id="q-inc" name="incoterm">{["FOB", "CIF", "CFR", "FCA", "DAP", "EXW"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label={t("chat.leadTime")} htmlFor="q-lead"><Input id="q-lead" name="lead" type="number" min={0} defaultValue={30} /></Field>
          </div>
          <Field label="Notes" htmlFor="q-notes"><Textarea id="q-notes" name="notes" /></Field>
          <Button type="submit" disabled={pending}>{t("dashboard.sendQuote")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RfqDialog({ categories, disabled }: { categories: string[]; disabled?: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const { pending, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button disabled={disabled} data-testid="new-rfq"><Plus aria-hidden /> {t("dashboard.newRfq")}</Button></DialogTrigger>
      <DialogContent title={t("dashboard.newRfq")} description={t("nav.items.submitRfq.1")}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          run(() => createRfqAction({ title: f.title, categoryId: f.categoryId, details: f.details, quantity: f.quantity, incoterm: f.incoterm, destination: f.destination, closesInDays: Number(f.days) }), "✓", () => setOpen(false));
        }}>
          <Field label="Title" htmlFor="r-title"><Input id="r-title" name="title" required minLength={5} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("common.category")} htmlFor="r-cat"><Select id="r-cat" name="categoryId">{categories.map((c) => <option key={c} value={c}>{(t.raw(`categories.${c}`) as string[])[0]}</option>)}</Select></Field>
            <Field label={t("chat.quantity")} htmlFor="r-qty"><Input id="r-qty" name="quantity" required /></Field>
            <Field label={t("chat.incoterm")} htmlFor="r-inc"><Select id="r-inc" name="incoterm">{["FOB", "CIF", "CFR", "DAP", "DDP", "EXW", "FCA"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Destination" htmlFor="r-dest"><Input id="r-dest" name="destination" required /></Field>
          </div>
          <Field label="Closes in (days)" htmlFor="r-days"><Input id="r-days" name="days" type="number" min={3} max={90} defaultValue={14} /></Field>
          <Field label="Details" htmlFor="r-det"><Textarea id="r-det" name="details" /></Field>
          <Button type="submit" disabled={pending}>{t("common.submit")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SaveSupplierButton({ companyId, saved }: { companyId: string; saved: boolean }) {
  const t = useTranslations("marketplace");
  const [s, setS] = React.useState(saved);
  const { pending, run } = useAction();
  return (
    <Button size="sm" variant="outline" disabled={pending} aria-pressed={s} onClick={() => run(async () => { const r = await toggleSaveSupplierAction(companyId); if (r.ok) setS(r.saved); return r; })}>
      {s ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />} {s ? t("saved") : t("save")}
    </Button>
  );
}

export function MandateForm({ initial, categories, countries }: { initial?: { minAmountUsd: number; maxAmountUsd: number; sectors: string[]; countries: string[]; instruments: string[]; minVerificationLevel: number; requiresAtaCertificate: boolean; riskNotes: string }; categories: string[]; countries: { code: string; label: string }[] }) {
  const t = useTranslations();
  const { pending, run } = useAction();
  const m = initial ?? { minAmountUsd: 10000, maxAmountUsd: 500000, sectors: [], countries: [], instruments: ["pre_export"], minVerificationLevel: 3, requiresAtaCertificate: false, riskNotes: "" };
  const chip = "inline-flex cursor-pointer items-center rounded-full border border-border px-3 py-1.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary";
  return (
    <form className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(() => saveMandateAction({
        minAmountUsd: Number(f.get("min")), maxAmountUsd: Number(f.get("max")), sectors: f.getAll("sectors").map(String), countries: f.getAll("countries").map(String),
        instruments: f.getAll("instruments").map(String), minVerificationLevel: Number(f.get("level")), requiresAtaCertificate: f.get("ata") === "on", riskNotes: String(f.get("risk") ?? ""),
      }), "✓");
    }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Min (USD)" htmlFor="m-min"><Input id="m-min" name="min" type="number" min={0} defaultValue={m.minAmountUsd} /></Field>
        <Field label="Max (USD)" htmlFor="m-max"><Input id="m-max" name="max" type="number" min={1} defaultValue={m.maxAmountUsd} /></Field>
        <Field label={t("marketplace.minLevel")} htmlFor="m-lvl"><Select id="m-lvl" name="level" defaultValue={m.minVerificationLevel}>{[2, 3, 4].map((l) => <option key={l} value={l}>L{l}</option>)}</Select></Field>
      </div>
      <fieldset><legend className="mb-2 text-sm font-semibold">{t("audience.financiers.instruments")}</legend><div className="flex flex-wrap gap-2">{INSTRUMENTS.map((k) => <label key={k} className={chip}><input type="checkbox" name="instruments" value={k} defaultChecked={m.instruments.includes(k)} className="sr-only" />{t(`instruments.${k}`)}</label>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm font-semibold">{t("common.category")} <span className="font-normal text-muted-foreground">(none = all)</span></legend><div className="flex flex-wrap gap-2">{categories.map((c) => <label key={c} className={chip}><input type="checkbox" name="sectors" value={c} defaultChecked={m.sectors.includes(c)} className="sr-only" />{(t.raw(`categories.${c}`) as string[])[0]}</label>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm font-semibold">{t("common.country")} <span className="font-normal text-muted-foreground">(none = all)</span></legend><div className="flex flex-wrap gap-2">{countries.map((c) => <label key={c.code} className={chip}><input type="checkbox" name="countries" value={c.code} defaultChecked={m.countries.includes(c.code)} className="sr-only" />{c.label}</label>)}</div></fieldset>
      <label className="flex items-center gap-3 text-sm font-medium"><Checkbox name="ata" defaultChecked={m.requiresAtaCertificate} /> {t("marketplace.ataOnly")}</label>
      <Field label="Risk notes" htmlFor="m-risk"><Textarea id="m-risk" name="risk" defaultValue={m.riskNotes} /></Field>
      <Button type="submit" disabled={pending} className="w-fit">{t("common.save")}</Button>
    </form>
  );
}

export function OfferDialog({ requestId, amount }: { requestId: string; amount: number }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const { pending, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Send aria-hidden /> {t("dashboard.offers")}</Button></DialogTrigger>
      <DialogContent title={t("dashboard.offers")} description={t("dealRoom.disclaimer")}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          run(() => sendOfferAction({ requestId, amountUsd: Number(f.amount), ratePct: Number(f.rate), tenorDays: Number(f.tenor), terms: f.terms }), "✓", () => setOpen(false));
        }}>
          <div className="grid grid-cols-3 gap-3">
            <Field label="USD" htmlFor="o-amt"><Input id="o-amt" name="amount" type="number" defaultValue={amount} /></Field>
            <Field label="Rate %" htmlFor="o-rate"><Input id="o-rate" name="rate" type="number" step="0.1" defaultValue={9.5} /></Field>
            <Field label="Tenor (days)" htmlFor="o-ten"><Input id="o-ten" name="tenor" type="number" defaultValue={120} /></Field>
          </div>
          <Field label="Terms" htmlFor="o-terms"><Textarea id="o-terms" name="terms" defaultValue="Indicative offer, subject to credit approval and documentation." /></Field>
          <Button type="submit" disabled={pending}>{t("common.send")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ServiceStatusButtons({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  const next = status === "requested" ? "quoted" : status === "quoted" ? "booked" : status === "booked" ? "completed" : null;
  if (!next) return <CheckCircle2 className="size-5 text-success" aria-label="Completed" />;
  return <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateServiceRequestAction(id, next))}>→ {next}</Button>;
}

export function ModuleButton({ enrolmentId, moduleId, done, label }: { enrolmentId: string; moduleId: string; done: boolean; label: string }) {
  const t = useTranslations("common");
  const { pending, run } = useAction();
  if (done) return <CheckCircle2 className="size-5 text-success" aria-label="Completed" />;
  return (
    <Button size="sm" variant="outline" disabled={pending} aria-label={label} onClick={() => run(() => completeModuleAction(enrolmentId, moduleId))}>{t("continue")}</Button>
  );
}

export function MarkAllRead({ label }: { label: string }) {
  const { pending, run } = useAction();
  return <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => markNotificationsReadAction())}>{label}</Button>;
}

export function SettingsForm({ fullName, locale }: { fullName: string; locale: string }) {
  const t = useTranslations();
  const { pending, run } = useAction();
  return (
    <form className="grid max-w-md gap-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => updateSettingsAction({ fullName: String(f.get("fullName")), locale: String(f.get("locale")) as "en" })); }}>
      <Field label={t("auth.fullName")} htmlFor="s-name"><Input id="s-name" name="fullName" defaultValue={fullName} /></Field>
      <Field label={t("common.language")} htmlFor="s-loc"><Select id="s-loc" name="locale" defaultValue={locale}><option value="en">English</option><option value="fr">Français</option></Select></Field>
      <Button type="submit" disabled={pending} className="w-fit">{t("common.save")}</Button>
    </form>
  );
}

export function RequestServiceDialog({ providerCompanyId, providerName }: { providerCompanyId: string; providerName: string }) {
  const t = useTranslations();
  const [open, setOpen] = React.useState(false);
  const { pending, run } = useAction();
  const modes = t.raw("audience.logistics.modes") as Record<string, string>;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" data-testid={`request-service-${providerCompanyId}`}><Send aria-hidden /> {t("service.request")}</Button></DialogTrigger>
      <DialogContent title={t("service.request")} description={providerName}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(() => requestServiceAction({ providerCompanyId, mode: String(f.get("mode")), details: String(f.get("details")) }), t("service.sent"), () => setOpen(false));
        }}>
          <Field label={t("service.mode")} htmlFor="rs-mode"><Select id="rs-mode" name="mode">{Object.entries(modes).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <Field label={t("service.details")} htmlFor="rs-det"><Textarea id="rs-det" name="details" required minLength={5} /></Field>
          <Button type="submit" disabled={pending}>{t("common.send")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
