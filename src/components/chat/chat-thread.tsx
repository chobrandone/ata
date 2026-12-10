"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowLeft, Banknote, Check, CheckCheck, Download, Eye, FileText, FlaskConical, Languages, Lock, LockOpen, Paperclip,
  Plus, Receipt, MessageSquarePlus, Send, ShieldAlert, ShieldCheck, Snowflake, X, Flag, Circle, CheckCircle2,
} from "lucide-react";
import {
  markReadAction, reportThreadAction, sendMessageAction, staffExportAction, staffFreezeAction, staffWarnAction, translateAction, typingAction,
} from "@/app/actions/chat";
import { acceptQuoteAction, decideOfferAction, requestFinanceAction, toggleMilestoneAction } from "@/app/actions/member";
import type { PublicMessage, ChatEvent } from "@/lib/chat/service";
import type { Attachment, FinanceOffer, Quote } from "@/lib/domain/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/overlays";
import { Field, Input, Select, Textarea, Checkbox } from "@/components/ui/primitives";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { INSTRUMENTS } from "@/lib/domain/finance";

interface Props {
  thread: { id: string; kind: string; subject: string; frozen: boolean; readAt: Record<string, string> };
  initialMessages: PublicMessage[];
  me: { companyId: string | null; userId: string; staff: boolean; locale: string };
  participants: { id: string; name: string; level: number }[];
  canPost: boolean;
  blockerText?: string;
  dealRoom: { id: string; summary: string; stage: string; milestones: { id: string; label: string; dueOn: string; doneAt?: string }[]; eligible: boolean } | null;
  financeOffers: (FinanceOffer & { financier: string })[];
  financeRequested: boolean;
  quotes: (Quote & { supplier: string })[];
  canAcceptQuotes: boolean;
}

const MASK = "[hidden until Deal Room]";

export function ChatThread(p: Props) {
  const t = useTranslations("chat");
  const tc = useTranslations("common");
  const tg = useTranslations("gate");
  const locale = useLocale();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [messages, setMessages] = React.useState(p.initialMessages);
  const [frozen, setFrozen] = React.useState(p.thread.frozen);
  const [readAt, setReadAt] = React.useState(p.thread.readAt);
  const [typing, setTyping] = React.useState<string | null>(null);
  const [text, setText] = React.useState("");
  const [files, setFiles] = React.useState<Attachment[]>([]);
  const [sending, setSending] = React.useState(false);
  const [card, setCard] = React.useState<null | "quote" | "sample_request" | "purchase_order" | "document">(null);
  const [finance, setFinance] = React.useState(false);
  const [joined, setJoined] = React.useState(false);
  const scroller = React.useRef<HTMLDivElement>(null);
  const typingTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = React.useRef(0);
  const otherCompanies = p.participants.filter((x) => x.id !== p.me.companyId);

  // Realtime via SSE
  React.useEffect(() => {
    const es = new EventSource(`/api/threads/${p.thread.id}/stream`);
    es.onmessage = (ev) => {
      const e = JSON.parse(ev.data) as ChatEvent;
      if (e.type === "message") {
        setMessages((m) => (m.some((x) => x.id === e.message.id) ? m : [...m, e.message]));
        setTyping(null);
        if (e.message.senderCompanyId !== p.me.companyId) markReadAction(p.thread.id);
      } else if (e.type === "typing") {
        setTyping(e.name);
        if (typingTimer.current) clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTyping(null), 3500);
      } else if (e.type === "read") {
        setReadAt((r) => ({ ...r, [e.companyId]: e.at }));
      } else if (e.type === "thread") {
        setFrozen(e.frozen);
      }
    };
    markReadAction(p.thread.id);
    return () => es.close();
  }, [p.thread.id, p.me.companyId]);

  React.useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, typing, reduce]);

  const onType = (v: string) => {
    setText(v);
    if (Date.now() - lastTypingSent.current > 2000 && !p.me.staff) {
      lastTypingSent.current = Date.now();
      typingAction(p.thread.id);
    }
  };

  const send = async (payload?: { kind: "quote" | "sample_request" | "purchase_order" | "document"; data: Record<string, unknown> }) => {
    if (sending) return;
    if (!payload && !text.trim() && !files.length) return;
    setSending(true);
    const res = await sendMessageAction({ threadId: p.thread.id, body: payload ? "" : text, kind: payload?.kind ?? "text", payload: payload?.data, attachments: files, lang: (locale === "fr" ? "fr" : "en") });
    setSending(false);
    if (!res.ok) {
      toast.error(res.error === "gate" ? t("masked") : res.error === "frozen" ? t("frozen") : tc("errorTitle"));
      return;
    }
    setMessages((m) => (m.some((x) => x.id === res.message.id) ? m : [...m, res.message]));
    if (res.message.flags.length) toast.warning(res.message.flags.includes("off_platform_payment") ? t("offPlatformWarning") : t("masked"));
    setText("");
    setFiles([]);
    setCard(null);
  };

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    const next: Attachment[] = [];
    for (const f of Array.from(list).slice(0, 5)) {
      if (f.size > 5_000_000) { toast.error(`${f.name}: > 5 MB`); continue; }
      const att: Attachment = { name: f.name, size: f.size, type: f.type };
      if (f.type.startsWith("image/") && f.size < 1_500_000) {
        att.dataUrl = await new Promise<string>((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result)); fr.readAsDataURL(f); });
      }
      next.push(att);
    }
    setFiles((x) => [...x, ...next].slice(0, 5));
  };

  // Read receipt: last own message read by any counterparty
  const lastMine = [...messages].reverse().find((m) => m.senderCompanyId === p.me.companyId && m.kind !== "system");
  const seen = lastMine && otherCompanies.some((c) => (readAt[c.id] ?? "") >= lastMine.createdAt);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3">
        <Link href={p.me.staff ? "/admin/oversight" : "/messages"} aria-label={tc("back")} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-muted lg:hidden"><ArrowLeft className="size-5" /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-bold">{p.thread.subject}</p>
          <p className="truncate text-xs text-muted-foreground">{t(`kinds.${p.thread.kind}`)} · {p.participants.map((x) => x.name).join(" · ") || "ATA trade desk"}</p>
        </div>
        {p.dealRoom && !p.me.staff ? (
          <Button size="sm" variant="gold" onClick={() => setFinance(true)} disabled={p.financeRequested}>
            <Banknote aria-hidden /> <span className="hidden sm:inline">{t("requestFinance")}</span>
          </Button>
        ) : null}
        {!p.me.staff && p.thread.kind !== "support" ? <ReportButton threadId={p.thread.id} /> : null}
      </div>

      {/* Persistent trade-desk banner */}
      <div role="note" className="flex items-center gap-2 border-b border-primary/15 bg-primary/5 px-4 py-2 text-xs font-medium text-primary dark:text-sky" data-testid="trade-desk-banner">
        <Eye className="size-4 shrink-0" aria-hidden /> {t("banner")}
      </div>
      {p.me.staff ? <StaffBar threadId={p.thread.id} frozen={frozen} onFrozen={setFrozen} joined={joined} onJoin={() => setJoined(true)} /> : null}

      <div className="flex min-h-0 flex-1">
        {/* Messages */}
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6" aria-live="polite" aria-relevant="additions" data-testid="messages">
          <ol className="mx-auto flex max-w-3xl flex-col gap-3">
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <MessageItem key={m.id} m={m} mine={m.senderUserId === p.me.userId} staffView={p.me.staff} locale={locale} />
              ))}
            </AnimatePresence>
          </ol>
          <div className="mx-auto mt-2 flex h-6 max-w-3xl items-center justify-between text-xs text-muted-foreground">
            <AnimatePresence>
              {typing ? (
                <motion.span key="typing" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2" data-testid="typing">
                  <span className="inline-flex gap-0.5">{[0, 1, 2].map((i) => <motion.span key={i} className="size-1.5 rounded-full bg-muted-foreground" animate={reduce ? undefined : { y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.12 }} />)}</span>
                  {t("typing", { name: typing.replace(/^Demo \w+ · /, "") })}
                </motion.span>
              ) : <span />}
            </AnimatePresence>
            {lastMine ? <span className="ml-auto inline-flex items-center gap-1" data-testid="receipt">{seen ? <CheckCheck className="size-3.5 text-primary" aria-hidden /> : <Check className="size-3.5" aria-hidden />}{seen ? t("read") : t("delivered")}</span> : null}
          </div>
        </div>

        {/* Deal Room side panel */}
        {p.dealRoom || p.quotes.length || p.financeOffers.length ? (
          <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-border bg-surface p-5 xl:block">
            {p.dealRoom ? <DealPanel dealRoom={p.dealRoom} readonly={p.me.staff} onChanged={() => router.refresh()} /> : null}
            {p.quotes.length ? <QuoteCompare quotes={p.quotes} canAccept={p.canAcceptQuotes} locale={locale} /> : null}
            {p.financeOffers.length ? <OffersPanel offers={p.financeOffers} locale={locale} canDecide={!p.me.staff && p.thread.kind !== "finance" || p.financeRequested} /> : null}
          </aside>
        ) : null}
      </div>

      {/* Composer */}
      <div className="border-t border-border bg-surface p-3 sm:p-4">
        {frozen ? (
          <p className="mx-auto flex max-w-3xl items-center justify-center gap-2 rounded-xl bg-danger-soft p-3 text-sm font-semibold text-danger"><Snowflake className="size-4" aria-hidden />{t("frozen")}</p>
        ) : !p.canPost || (p.me.staff && !joined) ? (
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm text-muted-foreground">{p.blockerText ?? t("staffView")}</p>
            {!p.me.staff ? <Button asChild size="sm" data-testid="subscribe-to-chat"><Link href="/membership?audience=buyer"><Lock aria-hidden /> {tg("subscribeToChat")}</Link></Button> : null}
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto max-w-3xl">
            {files.length ? (
              <ul className="mb-2 flex flex-wrap gap-2">
                {files.map((f, i) => (
                  <li key={i} className="inline-flex items-center gap-2 rounded-lg bg-muted px-2 py-1 text-xs">
                    {f.dataUrl ? <img src={f.dataUrl} alt="" className="size-6 rounded object-cover" /> : <FileText className="size-4" aria-hidden />}
                    <span className="max-w-40 truncate">{f.name}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} className="cursor-pointer"><X className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
              <label className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground" title={t("attach")}>
                <Paperclip className="size-5" aria-hidden /><span className="sr-only">{t("attach")}</span>
                <input type="file" multiple accept="image/*,application/pdf" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
              </label>
              {!p.me.staff ? <CardMenu onPick={setCard} /> : null}
              <label htmlFor="composer" className="sr-only">{t("placeholder")}</label>
              <textarea
                id="composer"
                data-testid="composer"
                value={text}
                onChange={(e) => onType(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                rows={1}
                placeholder={t("placeholder")}
                className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] focus:outline-none"
              />
              <Button type="submit" size="icon" disabled={sending || (!text.trim() && !files.length)} aria-label={tc("send")} data-testid="send" className="rounded-xl"><Send /></Button>
            </div>
          </form>
        )}
      </div>

      <CardDialog kind={card} onClose={() => setCard(null)} onSubmit={(data) => card && send({ kind: card, data })} />
      {p.dealRoom ? <FinanceDialog open={finance} onOpenChange={setFinance} dealRoomId={p.dealRoom.id} onDone={() => router.refresh()} /> : null}
    </div>
  );
}

/* ───────── Message bubble ───────── */
function MessageItem({ m, mine, staffView, locale }: { m: PublicMessage; mine: boolean; staffView: boolean; locale: string }) {
  const t = useTranslations("chat");
  const reduce = useReducedMotion();
  const [translated, setTranslated] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [showOrig, setShowOrig] = React.useState(false);

  if (m.kind === "system") {
    const warn = m.body === "off_platform_warning";
    const text = warn ? t("offPlatformWarning") : m.body === "thread_frozen" ? t("frozen") : m.body === "thread_unfrozen" ? "✓" : m.body === "staff_warning" ? t("warn") : m.body;
    return (
      <motion.li layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-center" data-testid={warn ? "off-platform-warning" : "system-message"}>
        <p className={cn("flex max-w-lg items-start gap-2 rounded-xl px-4 py-2.5 text-xs font-medium", warn || m.isStaff ? "bg-warning-soft text-warning-foreground" : "bg-muted text-muted-foreground")}>
          {warn ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />}
          <span>{m.isStaff && !warn ? <strong>ATA trade desk · </strong> : null}{text}</span>
        </p>
      </motion.li>
    );
  }

  const translate = async () => {
    if (translated) { setTranslated(null); return; }
    setBusy(true);
    const r = await translateAction(m.id, locale === "fr" ? "fr" : "en");
    setBusy(false);
    if (r.ok) {
      setTranslated(r.text);
      if (r.provider === "stub") toast.info(t("translationStub"));
    }
  };

  const body = showOrig && m.originalBody ? m.originalBody : m.body;
  const parts = body.split(MASK);

  return (
    <motion.li
      layout
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: mine ? 24 : -24, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn("flex flex-col", mine ? "items-end" : "items-start")}
      data-testid="message"
    >
      <span className="mb-1 px-1 text-[11px] text-muted-foreground">
        {m.isStaff ? <span className="font-semibold text-primary">ATA trade desk</span> : mine ? null : m.senderName.replace(/^Demo \w+ · /, "")}
        {" "}· {formatDate(m.createdAt, locale, { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}
      </span>
      {m.kind !== "text" ? (
        <StructuredCard m={m} mine={mine} locale={locale} />
      ) : (
        <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-soft sm:max-w-[70%]", m.isStaff ? "bg-gold/20 text-foreground ring-1 ring-gold/40" : mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-surface text-foreground ring-1 ring-border")}>
          {body ? (
            <p className="whitespace-pre-wrap break-words" data-testid="message-body">
              {parts.map((part, i) => (
                <React.Fragment key={i}>
                  {part}
                  {i < parts.length - 1 ? <span className={cn("mx-0.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 align-middle text-xs font-semibold", mine ? "bg-white/20" : "bg-muted text-muted-foreground")} data-testid="masked"><Lock className="size-3" aria-hidden />{t("maskedChip")}<span className="sr-only">{t("masked")}</span></span> : null}
                </React.Fragment>
              ))}
            </p>
          ) : null}
          {m.attachments.length ? (
            <ul className="mt-2 space-y-1.5">
              {m.attachments.map((a, i) => (
                <li key={i}>
                  {a.dataUrl ? <img src={a.dataUrl} alt={a.name} className="max-h-48 rounded-lg" /> : (
                    <span className={cn("inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs", mine ? "bg-white/15" : "bg-muted")}><FileText className="size-4" aria-hidden />{a.name} · {(a.size / 1024).toFixed(0)} KB</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <AnimatePresence>
            {translated ? <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={cn("mt-2 border-t pt-2 text-sm italic", mine ? "border-white/20" : "border-border")}>{translated}</motion.p> : null}
          </AnimatePresence>
        </div>
      )}
      <span className="mt-1 flex items-center gap-2 px-1">
        {m.kind === "text" && m.body ? (
          <button type="button" onClick={translate} disabled={busy} className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary">
            <Languages className="size-3" aria-hidden /> {translated ? t("showOriginal") : t("translate")}
          </button>
        ) : null}
        {staffView && m.flags.length ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold uppercase text-warning-foreground" data-testid="flag"><Flag className="size-3" aria-hidden />{t("flagged")}: {m.flags.join(", ")}</span>
        ) : null}
        {staffView && m.originalBody ? (
          <button type="button" onClick={() => setShowOrig((s) => !s)} className="cursor-pointer text-[11px] font-semibold text-primary hover:underline">{showOrig ? "masked" : "original"}</button>
        ) : null}
      </span>
    </motion.li>
  );
}

function StructuredCard({ m, mine, locale }: { m: PublicMessage; mine: boolean; locale: string }) {
  const t = useTranslations("chat");
  const tc = useTranslations("common");
  const p = (m.payload ?? {}) as Record<string, string | number | null>;
  const meta = {
    quote: { Icon: Receipt, tone: "from-primary/10 border-primary/30" },
    sample_request: { Icon: FlaskConical, tone: "from-sky/15 border-sky/40" },
    purchase_order: { Icon: FileText, tone: "from-gold/15 border-gold/40" },
    document: { Icon: FileText, tone: "from-success/10 border-success/30" },
  }[m.kind as "quote"] ?? { Icon: FileText, tone: "" };
  const rows: [string, React.ReactNode][] = [];
  if (p.product) rows.push(["", <strong key="p">{String(p.product)}</strong>]);
  if (p.quantity) rows.push([t("quantity"), String(p.quantity)]);
  if (p.incoterm) rows.push([t("incoterm"), String(p.incoterm)]);
  if ("price" in p) rows.push([t("price"), p.price ? formatMoney(Number(p.price), String(p.currency ?? "USD"), locale) : tc("priceTbc")]);
  if (p.rate) rows.push(["Rate", `${p.rate}%`]);
  if (p.tenor) rows.push(["Tenor", t("days", { count: Number(p.tenor) })]);
  if (p.leadTimeDays) rows.push([t("leadTime"), t("days", { count: Number(p.leadTimeDays) })]);
  if (p.poNumber) rows.push([t("poNumber"), String(p.poNumber)]);
  if (p.title) rows.push(["", String(p.title)]);
  if (p.courier) rows.push(["Courier", String(p.courier)]);
  if (p.terms) rows.push(["", String(p.terms)]);
  return (
    <div className={cn("w-[min(85%,340px)] overflow-hidden rounded-2xl border bg-gradient-to-br to-surface shadow-soft", meta.tone, mine && "ml-auto")} data-testid={`card-${m.kind}`}>
      <div className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5">
        <meta.Icon className="size-4 text-primary" aria-hidden />
        <span className="text-xs font-bold uppercase tracking-wider">{t(`cards.${m.kind as "quote"}`)}</span>
        {p.status ? <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase">{String(p.status)}</span> : null}
      </div>
      <dl className="space-y-1.5 px-4 py-3 text-sm">
        {rows.map(([k, v], i) => <div key={i} className="flex justify-between gap-3">{k ? <dt className="text-muted-foreground">{k}</dt> : null}<dd className={cn(!k && "w-full")}>{v}</dd></div>)}
      </dl>
      {m.attachments.length ? <p className="flex items-center gap-2 border-t border-border/60 px-4 py-2 text-xs"><Paperclip className="size-3.5" aria-hidden />{m.attachments[0].name}</p> : null}
    </div>
  );
}

/* ───────── Cards ───────── */
function CardMenu({ onPick }: { onPick: (k: "quote" | "sample_request" | "purchase_order" | "document") => void }) {
  const t = useTranslations("chat");
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={t("insert")} onClick={() => setOpen((o) => !o)} className="inline-flex size-10 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"><Plus className={cn("size-5 transition-transform", open && "rotate-45")} /></button>
      <AnimatePresence>
        {open ? (
          <motion.ul role="menu" initial={{ opacity: 0, y: 6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6 }} className="absolute bottom-12 left-0 z-20 w-56 rounded-xl border border-border bg-surface p-1 shadow-lift">
            {(["quote", "sample_request", "purchase_order", "document"] as const).map((k) => (
              <li key={k} role="none"><button role="menuitem" type="button" onClick={() => { onPick(k); setOpen(false); }} className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">{t(`cards.${k}`)}</button></li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function CardDialog({ kind, onClose, onSubmit }: { kind: null | "quote" | "sample_request" | "purchase_order" | "document"; onClose: () => void; onSubmit: (d: Record<string, unknown>) => void }) {
  const t = useTranslations("chat");
  const tc = useTranslations("common");
  return (
    <Dialog open={!!kind} onOpenChange={(o) => !o && onClose()}>
      {kind ? (
        <DialogContent title={t(`cards.${kind}`)}>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
              onSubmit({ ...f, price: f.price ? Number(f.price) : null, leadTimeDays: f.leadTimeDays ? Number(f.leadTimeDays) : undefined, status: kind === "purchase_order" ? "issued" : kind === "sample_request" ? "proposed" : undefined });
            }}
          >
            <Field label="Product" htmlFor="c-product"><Input id="c-product" name="product" required /></Field>
            {kind !== "document" ? <Field label={t("quantity")} htmlFor="c-qty"><Input id="c-qty" name="quantity" required /></Field> : <Field label="Title" htmlFor="c-title"><Input id="c-title" name="title" required /></Field>}
            {kind === "quote" || kind === "purchase_order" ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("incoterm")} htmlFor="c-inc"><Select id="c-inc" name="incoterm">{["FOB", "CIF", "CFR", "DAP", "EXW", "FCA", "DDP"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
                <Field label={`${t("price")} (USD)`} htmlFor="c-price" hint={tc("priceTbc")}><Input id="c-price" name="price" type="number" min={0} step="0.01" /></Field>
              </div>
            ) : null}
            {kind === "quote" ? <Field label={t("leadTime")} htmlFor="c-lt"><Input id="c-lt" name="leadTimeDays" type="number" min={0} /></Field> : null}
            {kind === "purchase_order" ? <Field label={t("poNumber")} htmlFor="c-po"><Input id="c-po" name="poNumber" required /></Field> : null}
            {kind === "sample_request" ? <Field label="Courier" htmlFor="c-cour"><Input id="c-cour" name="courier" defaultValue="Express courier" /></Field> : null}
            <Button type="submit" className="mt-2"><Send aria-hidden /> {tc("send")}</Button>
          </form>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function ReportButton({ threadId }: { threadId: string }) {
  const t = useTranslations("report");
  const tc = useTranslations("common");
  const [open, setOpen] = React.useState(false);
  const [pending, start] = React.useTransition();
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={t("button")} data-testid="report-thread"><Flag aria-hidden /> <span className="hidden sm:inline">{t("button")}</span></Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={t("title")} description={t("help")}>
          <form className="grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
            start(async () => {
              const r = await reportThreadAction(threadId, reason);
              if (r.ok) { toast.success(t("sent")); setOpen(false); } else toast.error(tc("errorTitle"));
            });
          }}>
            <Field label={t("reason")} htmlFor="rep-reason"><Textarea id="rep-reason" name="reason" required minLength={5} /></Field>
            <Button type="submit" disabled={pending}>{tc("send")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ───────── Staff bar ───────── */
function StaffBar({ threadId, frozen, onFrozen, joined, onJoin }: { threadId: string; frozen: boolean; onFrozen: (f: boolean) => void; joined: boolean; onJoin: () => void }) {
  const t = useTranslations("chat");
  const [warn, setWarn] = React.useState(false);
  const download = async () => {
    const r = await staffExportAction(threadId);
    if (!r.ok) return;
    const url = URL.createObjectURL(new Blob([r.json], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `thread-${threadId}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-warning-soft/60 px-4 py-2 text-xs" data-testid="staff-bar">
      <ShieldCheck className="size-4 text-warning-foreground" aria-hidden />
      <span className="font-semibold text-warning-foreground">{t("staffView")}</span>
      <div className="ml-auto flex flex-wrap gap-1.5">
        {!joined ? <Button size="sm" variant="outline" onClick={onJoin} data-testid="join-thread"><MessageSquarePlus aria-hidden /> {t("join")}</Button> : null}
        <Button size="sm" variant="outline" onClick={() => setWarn(true)}><AlertTriangle aria-hidden /> {t("warn")}</Button>
        <Button size="sm" variant={frozen ? "success" : "danger"} onClick={async () => { const r = await staffFreezeAction(threadId, !frozen); if (r.ok) { onFrozen(!frozen); toast.success(frozen ? t("unfreeze") : t("freeze")); } }} data-testid="freeze">
          {frozen ? <LockOpen aria-hidden /> : <Snowflake aria-hidden />} {frozen ? t("unfreeze") : t("freeze")}
        </Button>
        <Button size="sm" variant="outline" onClick={download}><Download aria-hidden /> {t("export")}</Button>
      </div>
      <Dialog open={warn} onOpenChange={setWarn}>
        <DialogContent title={t("warn")}>
          <form className="grid gap-3" onSubmit={async (e) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("text") ?? ""); await staffWarnAction(threadId, text); setWarn(false); }}>
            <Textarea name="text" required defaultValue="Reminder from the ATA trade desk: keep negotiations and payments on the platform." />
            <Button type="submit">{t("warn")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ───────── Deal Room ───────── */
function DealPanel({ dealRoom, readonly, onChanged }: { dealRoom: NonNullable<Props["dealRoom"]>; readonly: boolean; onChanged: () => void }) {
  const t = useTranslations("chat");
  const locale = useLocale();
  const [ms, setMs] = React.useState(dealRoom.milestones);
  const done = ms.filter((m) => m.doneAt).length;
  return (
    <section aria-label="Deal Room" className="mb-8">
      <p className="eyebrow">Deal Room</p>
      <p className="mt-1 font-display font-bold">{dealRoom.summary}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><motion.div className="h-full bg-gradient-to-r from-primary to-trade-green" animate={{ width: `${(done / ms.length) * 100}%` }} /></div>
      <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("milestones")}</h3>
      <ol className="mt-2 space-y-1">
        {ms.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              disabled={readonly}
              onClick={async () => { setMs((x) => x.map((y) => (y.id === m.id ? { ...y, doneAt: y.doneAt ? undefined : new Date().toISOString() } : y))); await toggleMilestoneAction(dealRoom.id, m.id); onChanged(); }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted disabled:cursor-default"
            >
              {m.doneAt ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : <Circle className="size-5 text-muted-foreground" aria-hidden />}
              <span className={cn("flex-1 capitalize", m.doneAt && "text-muted-foreground line-through")}>{m.label}</span>
              <span className="text-xs text-muted-foreground">{formatDate(m.dueOn, locale, { day: "numeric", month: "short" })}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function QuoteCompare({ quotes, canAccept, locale }: { quotes: (Quote & { supplier: string })[]; canAccept: boolean; locale: string }) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <section className="mb-8" aria-label={t("dashboard.compareQuotes")}>
      <p className="eyebrow">{t("dashboard.compareQuotes")}</p>
      <div className="mt-3 space-y-2">
        {quotes.map((q) => (
          <div key={q.id} className="rounded-xl border border-border p-3 text-sm">
            <p className="font-semibold">{q.supplier.replace(/^Demo \w+ · /, "")}</p>
            <dl className="mt-1 grid grid-cols-2 gap-1 text-xs">
              <dt className="text-muted-foreground">{t("chat.price")}</dt><dd>{q.unitPrice ? formatMoney(q.unitPrice, q.currency, locale) : t("common.priceTbc")}</dd>
              <dt className="text-muted-foreground">{t("chat.incoterm")}</dt><dd>{q.incoterm}</dd>
              <dt className="text-muted-foreground">{t("chat.leadTime")}</dt><dd>{t("chat.days", { count: q.leadTimeDays })}</dd>
            </dl>
            {canAccept ? <Button size="sm" className="mt-2 w-full" onClick={async () => { const r = await acceptQuoteAction(q.id); if (r.ok) router.push(`/messages/${r.threadId}`); }}>Deal Room →</Button> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function OffersPanel({ offers, locale, canDecide }: { offers: (FinanceOffer & { financier: string })[]; locale: string; canDecide: boolean }) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  return (
    <section aria-label={t("offers")}>
      <p className="eyebrow">{t("offers")}</p>
      <div className="mt-3 space-y-2">
        {offers.map((o) => (
          <div key={o.id} className="rounded-xl border border-border p-3 text-sm">
            <p className="font-semibold">{o.financier.replace(/^Demo \w+ · /, "")}</p>
            <p className="text-xs text-muted-foreground">{formatMoney(o.amountUsd, "USD", locale)} · {o.ratePct}% · {o.tenorDays}d</p>
            <p className="mt-1 text-xs uppercase text-muted-foreground">{o.status}</p>
            {canDecide && o.status === "sent" ? (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <Button size="sm" variant="success" onClick={async () => { await decideOfferAction(o.id, true); router.refresh(); }}>✓</Button>
                <Button size="sm" variant="outline" onClick={async () => { await decideOfferAction(o.id, false); router.refresh(); }}>✕</Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function FinanceDialog({ open, onOpenChange, dealRoomId, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; dealRoomId: string; onDone: () => void }) {
  const t = useTranslations();
  const [consent, setConsent] = React.useState(false);
  const [pending, start] = React.useTransition();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={t("chat.requestFinance")} description={t("dealRoom.disclaimer")}>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await requestFinanceAction({ dealRoomId, instrument: String(f.get("instrument")) as "pre_export", amountUsd: Number(f.get("amount")), consent: consent as true });
              if (r.ok) {
                toast.success(`${r.matched} ${t("dashboard.dealPacks").toLowerCase()}`);
                onOpenChange(false);
                onDone();
              } else toast.error(r.error);
            });
          }}
        >
          <Field label={t("audience.financiers.instruments")} htmlFor="fi-inst">
            <Select id="fi-inst" name="instrument">{INSTRUMENTS.map((k) => <option key={k} value={k}>{t(`instruments.${k}`)}</option>)}</Select>
          </Field>
          <Field label="USD" htmlFor="fi-amt"><Input id="fi-amt" name="amount" type="number" min={1000} step={1000} defaultValue={100000} required /></Field>
          <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
            <Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" required />
            <span>{t("dealRoom.how.2.1")}</span>
          </label>
          <Button type="submit" disabled={!consent || pending}><Banknote aria-hidden /> {t("chat.requestFinance")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
