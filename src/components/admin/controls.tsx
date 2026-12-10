"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Ban, CalendarPlus, Check, CheckCircle2, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";
import {
  addArticleAction, addCohortAction, addEventAction, approveMemberAction, issueCertificateAction, recordInspectionAction, rejectApplicationAction, resetDemoAction,
  reviewDocumentAction, runExpiryCheckAction, scheduleInspectionAction, setLevelAction, setPlanAction, setReportStatusAction, setSuspendedAction,
  updateMarketAccessAction, updatePlanPricesAction,
} from "@/app/actions/admin";
import { celebrate } from "@/lib/confetti";

function useRun() {
  const router = useRouter();
  const tv = useTranslations("verify");
  const explain = (e?: string) => {
    if (e === "unpaid") return tv("unpaid");
    if (e?.startsWith("missing:")) return e.slice(8).split(",").map((k) => tv(`req.${k}`)).join(" · ");
    return e;
  };
  const [pending, start] = React.useTransition();
  const go = (fn: () => Promise<{ ok: boolean; error?: string }>, msg = "✓", after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); after?.(); router.refresh(); } else { toast.error(explain(r.error)); router.refresh(); };
    });
  return { pending, go };
}

/** Lists the evidence still missing; approval stays disabled until the file is complete. */
export function ApproveButtons({ companyId, paid, missing, target }: { companyId: string; paid: boolean; missing: string[]; target: number }) {
  const t = useTranslations("admin");
  const tv = useTranslations("verify");
  const { pending, go } = useRun();
  const ready = paid && missing.length === 0;
  return (
    <div className="flex flex-col gap-3 sm:items-end">
      {ready ? (
        <p className="text-sm font-semibold text-success">{tv("ready", { level: target })}</p>
      ) : (
        <div className="text-sm" data-testid={`missing-${companyId}`}>
          <p className="font-semibold">{tv("needed", { level: target })}</p>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            {!paid ? <li>{tv("unpaid")}</li> : null}
            {missing.map((m) => <li key={m}>{tv(`req.${m}`)}</li>)}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="success" disabled={pending || !ready} data-testid={`approve-${companyId}`} onClick={() => go(() => approveMemberAction(companyId), t("approve"), () => celebrate())}>
          <Check aria-hidden /> {t("approve")}
        </Button>
        <RejectDialog companyId={companyId} />
      </div>
    </div>
  );
}

export function IssueCertificate({ enrolmentId }: { enrolmentId: string }) {
  const t = useTranslations("verify");
  const { pending, go } = useRun();
  return <Button size="sm" variant="success" disabled={pending} data-testid={`certify-${enrolmentId}`} onClick={() => go(() => issueCertificateAction(enrolmentId), "✓", () => celebrate())}><Check aria-hidden /> {t("issue")}</Button>;
}

function RejectDialog({ companyId }: { companyId: string }) {
  const t = useTranslations("admin");
  const [open, setOpen] = React.useState(false);
  const { pending, go } = useRun();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><X aria-hidden /> {t("reject")}</Button></DialogTrigger>
      <DialogContent title={t("reject")}>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const note = String(new FormData(e.currentTarget).get("note")); go(() => rejectApplicationAction(companyId, note), "✓", () => setOpen(false)); }}>
          <Textarea name="note" required placeholder="What is missing?" />
          <Button type="submit" disabled={pending}>{t("reject")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DocReview({ docId }: { docId: string }) {
  const { pending, go } = useRun();
  return (
    <div className="flex gap-1">
      <Button size="iconSm" variant="success" aria-label="Accept document" disabled={pending} onClick={() => go(() => reviewDocumentAction(docId, "accepted"))}><Check /></Button>
      <Button size="iconSm" variant="outline" aria-label="Reject document" disabled={pending} onClick={() => go(() => reviewDocumentAction(docId, "rejected"))}><X /></Button>
    </div>
  );
}

export function MemberControls({ companyId, state, level, planId, plans }: { companyId: string; state: string; level: number; planId?: string; plans: string[] }) {
  const t = useTranslations("admin");
  const { pending, go } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`ml-${companyId}`}>{t("setLevel")}</label>
      <Select id={`ml-${companyId}`} data-testid={`level-${companyId}`} value={level} disabled={pending} onChange={(e) => go(() => setLevelAction(companyId, Number(e.target.value) as 1))} className="h-9 w-20 text-sm">
        {[1, 2, 3, 4].map((l) => <option key={l} value={l}>L{l}</option>)}
      </Select>
      <label className="sr-only" htmlFor={`mp-${companyId}`}>Plan</label>
      <Select id={`mp-${companyId}`} defaultValue={planId ?? ""} disabled={pending} onChange={(e) => go(() => setPlanAction(companyId, e.target.value))} className="h-9 w-40 text-sm">
        <option value="" disabled>—</option>
        {plans.map((p) => <option key={p} value={p}>{p}</option>)}
      </Select>
      {state === "suspended" ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => setSuspendedAction(companyId, false))}><RotateCcw aria-hidden /> {t("reactivate")}</Button>
      ) : (
        <Button size="sm" variant="danger" disabled={pending} data-testid={`suspend-${companyId}`} onClick={() => go(() => setSuspendedAction(companyId, true))}><Ban aria-hidden /> {t("suspend")}</Button>
      )}
    </div>
  );
}

export function ScheduleInspection({ companyId }: { companyId: string }) {
  const t = useTranslations("admin");
  const { pending, go } = useRun();
  const [date, setDate] = React.useState(() => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`ins-${companyId}`}>{t("schedule")}</label>
      <Input id={`ins-${companyId}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 w-40 text-sm" />
      <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => scheduleInspectionAction(companyId, date))}><CalendarPlus aria-hidden /> {t("schedule")}</Button>
    </div>
  );
}

export function InspectionOutcome({ id }: { id: string }) {
  const { pending, go } = useRun();
  return (
    <div className="flex gap-1">
      <Button size="sm" variant="success" disabled={pending} onClick={() => go(() => recordInspectionAction(id, "passed"))}><CheckCircle2 aria-hidden /> Passed</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => recordInspectionAction(id, "failed"))}>Failed</Button>
    </div>
  );
}

export function ExpiryCheckButton() {
  const { pending, go } = useRun();
  return <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => runExpiryCheckAction())}>Run document expiry check</Button>;
}

export function ReportControls({ id, status }: { id: string; status: string }) {
  const { pending, go } = useRun();
  if (status === "closed") return <CheckCircle2 className="size-5 text-success" aria-label="Closed" />;
  return (
    <div className="flex gap-1">
      {status === "open" ? <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => setReportStatusAction(id, "investigating"))}>Investigate</Button> : null}
      <Button size="sm" variant="success" disabled={pending} onClick={() => go(() => setReportStatusAction(id, "closed"))}>Close</Button>
    </div>
  );
}

export function PriceEditor({ planId, xaf, usd, eur }: { planId: string; xaf: number | null; usd: number | null; eur: number | null }) {
  const { pending, go } = useRun();
  const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); go(() => updatePlanPricesAction({ planId, priceXaf: num(f.get("xaf")), priceUsd: num(f.get("usd")), priceEur: num(f.get("eur")) })); }}>
      {([["xaf", xaf], ["usd", usd], ["eur", eur]] as const).map(([k, v]) => (
        <label key={k} className="text-xs font-semibold uppercase text-muted-foreground">{k}
          <Input name={k} type="number" min={0} defaultValue={v ?? ""} placeholder="TBC" className="mt-1 h-9 w-28 text-sm" />
        </label>
      ))}
      <Button size="sm" type="submit" disabled={pending}>Save</Button>
    </form>
  );
}

export function MarketAccessRow({ row }: { row: { country: string; agoa: string; afcfta: string; euScheme: string | null; notes: string } }) {
  const { pending, go } = useRun();
  return (
    <form className="grid gap-2 md:grid-cols-[100px_160px_140px_100px_1fr_auto] md:items-center" onSubmit={(e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      go(() => updateMarketAccessAction({ country: row.country, agoa: f.agoa as "eligible", afcfta: f.afcfta as "trading", euScheme: f.eu || null, notes: f.notes }));
    }} data-testid={`ma-${row.country}`}>
      <span className="font-semibold">{row.country}</span>
      <Select name="agoa" defaultValue={row.agoa} aria-label="AGOA" className="h-9 text-sm">{["eligible", "not_eligible", "under_review", "not_applicable"].map((x) => <option key={x}>{x}</option>)}</Select>
      <Select name="afcfta" defaultValue={row.afcfta} aria-label="AfCFTA" className="h-9 text-sm">{["trading", "ratified", "signed", "not_signed"].map((x) => <option key={x}>{x}</option>)}</Select>
      <Input name="eu" defaultValue={row.euScheme ?? ""} aria-label="EU scheme" className="h-9 text-sm" />
      <Input name="notes" defaultValue={row.notes} aria-label="Notes" className="h-9 text-sm" />
      <Button size="sm" type="submit" disabled={pending}>Save</Button>
    </form>
  );
}

export function ContentForms() {
  const { pending, go } = useRun();
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form className="grid gap-2 rounded-2xl border border-border p-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; go(() => addArticleAction({ kind: f.kind as "news", titleEn: f.titleEn, titleFr: f.titleFr, summaryEn: f.summaryEn, summaryFr: f.summaryFr, bodyEn: f.bodyEn, bodyFr: f.bodyFr }), "Published", () => (e.target as HTMLFormElement).reset()); }}>
        <p className="font-semibold">New insight</p>
        <Select name="kind" aria-label="Kind" className="h-9 text-sm"><option>insight</option><option>guide</option><option>news</option></Select>
        <Input name="titleEn" placeholder="Title (EN)" required /><Input name="titleFr" placeholder="Titre (FR)" required />
        <Input name="summaryEn" placeholder="Summary (EN)" /><Input name="summaryFr" placeholder="Résumé (FR)" />
        <Textarea name="bodyEn" placeholder="Body (EN)" /><Textarea name="bodyFr" placeholder="Corps (FR)" />
        <Button size="sm" type="submit" disabled={pending}>Publish</Button>
      </form>
      <form className="grid content-start gap-2 rounded-2xl border border-border p-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; go(() => addEventAction({ kind: f.kind as "event", titleEn: f.titleEn, titleFr: f.titleFr, startsAt: f.startsAt, location: f.location }), "Added", () => (e.target as HTMLFormElement).reset()); }}>
        <p className="font-semibold">New event</p>
        <Select name="kind" aria-label="Kind" className="h-9 text-sm"><option>event</option><option>webinar</option><option>cohort</option></Select>
        <Input name="titleEn" placeholder="Title (EN)" required /><Input name="titleFr" placeholder="Titre (FR)" required />
        <Input name="startsAt" type="datetime-local" required aria-label="Starts" /><Input name="location" placeholder="Location" required />
        <Button size="sm" type="submit" disabled={pending}>Add</Button>
      </form>
      <form className="grid content-start gap-2 rounded-2xl border border-border p-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; go(() => addCohortAction({ name: f.name, startsOn: f.startsOn, endsOn: f.endsOn, format: f.format, seats: Number(f.seats) }), "Added", () => (e.target as HTMLFormElement).reset()); }}>
        <p className="font-semibold">New Academy cohort</p>
        <Input name="name" placeholder="Cohort name" required />
        <Field label="Starts" htmlFor="co-s"><Input id="co-s" name="startsOn" type="date" required /></Field>
        <Field label="Ends" htmlFor="co-e"><Input id="co-e" name="endsOn" type="date" required /></Field>
        <Input name="format" placeholder="Format" defaultValue="Douala & online" /><Input name="seats" type="number" defaultValue={30} aria-label="Seats" />
        <Button size="sm" type="submit" disabled={pending}>Add</Button>
      </form>
    </div>
  );
}

export function ResetDemoButton() {
  const { pending, go } = useRun();
  return <Button size="sm" variant="outline" disabled={pending} onClick={() => { if (confirm("Reset all demo data to the seed?")) go(() => resetDemoAction(), "Demo data reset"); }}>Reset demo data</Button>;
}
