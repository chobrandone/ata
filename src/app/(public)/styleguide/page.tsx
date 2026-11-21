import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Check, Lock } from "lucide-react";
import { PageHero, Section, SectionHeading, EmptyState } from "@/components/sections/common";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, Select, Textarea, Checkbox, Skeleton, Progress, Avatar, Kbd } from "@/components/ui/primitives";
import { Accordion } from "@/components/ui/overlays";
import { Counter, Magnetic, Marquee, Reveal, Stagger, StaggerItem, TiltCard, WordReveal } from "@/components/motion";
import { VerificationBadge } from "@/components/brand/verification-badge";
import { LevelProgression } from "@/components/brand/level-progression";
import { LockedName } from "@/components/brand/locked-name";
import { CategoryArt } from "@/components/brand/category-art";
import { Logo, LogoMark } from "@/components/brand/logo";
import { StaticGlobe } from "@/components/brand/globe";
import { StyleguideInteractive } from "@/components/styleguide/interactive";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  ["Navy 900", "#071931", "--navy-900"], ["Navy 800", "#0B2546", "--navy-800"], ["ALA blue", "#054A91", "--blue-600"], ["Sky", "#76BAF9", "--sky-400"],
  ["Trade green", "#249960", "--green-500"], ["Gold", "#E8A33D", "--gold-500"], ["Off-white", "#F2F7FC", "--sky-50"],
];
const semantic = ["background", "surface", "surface-2", "muted", "primary", "accent", "success", "warning", "danger", "border"];
const motionTokens = [["--dur-fast", "150ms", "Hover, press, toggles"], ["--dur-base", "250ms", "Menus, tabs, toasts"], ["--dur-slow", "400ms", "Reveals, dialogs, page transitions"], ["--ease-out", "cubic-bezier(.22,1,.36,1)", "Entrances"], ["--ease-in-out", "cubic-bezier(.65,0,.35,1)", "Loops, ambient"], ["--ease-spring", "cubic-bezier(.34,1.56,.64,1)", "Badges, counters"]];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-3xl border border-border bg-surface p-6 shadow-soft">
      <h3 className="mb-5 font-display text-lg font-bold">{title}</h3>
      {children}
    </div>
  );
}

export default async function Styleguide() {
  const t = await getTranslations();
  return (
    <>
      <PageHero eyebrow="ATA Trade Hub" title={t("styleguide.title")} sub={t("styleguide.sub")} />
      <Section>
        <SectionHeading eyebrow="Tokens" title="Colour" sub="Primitive → semantic → component. All UI colours come from CSS variables, with light and dark themes; text pairs meet WCAG AA." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {swatches.map(([n, hex, v]) => (
            <div key={n} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="h-20" style={{ background: hex }} />
              <div className="p-3 text-xs"><p className="font-semibold">{n}</p><p className="font-mono text-muted-foreground">{hex}</p><p className="font-mono text-muted-foreground">{v}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {semantic.map((s) => <span key={s} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-mono"><span className="size-4 rounded-full border border-border" style={{ background: `var(--${s})` }} />--{s}</span>)}
        </div>
      </Section>

      <Section tone="surface">
        <SectionHeading eyebrow="Type" title="Manrope × Inter" sub="Manrope 700–800 for display; Inter for body and interface. Base 16px, 1.5–1.7 line-height." />
        <div className="space-y-4">
          <p className="font-display text-6xl font-extrabold leading-none">Display 60</p>
          <p className="font-display text-4xl font-extrabold">Heading 36 · Export readiness</p>
          <p className="font-display text-2xl font-bold">Heading 24 · Verified marketplace</p>
          <p className="text-lg text-muted-foreground">Body large 18 · Every listing carries origin, volume, MOQ, certifications and HS code.</p>
          <p>Body 16 · The platform arranges and documents. It never lends or holds funds.</p>
          <p className="eyebrow">Eyebrow · 12 · tracking 0.14em</p>
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Components" title="Core components" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Block title="Buttons">
            <div className="flex flex-wrap gap-3">
              <Button>Primary</Button><Button variant="gold">Gold CTA</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button>
              <Button variant="success"><Check /> Success</Button><Button variant="danger">Danger</Button><Button disabled>Disabled</Button><Button size="sm">Small</Button><Button size="lg">Large <ArrowRight /></Button>
              <Magnetic><Button variant="gold">Magnetic</Button></Magnetic>
            </div>
            <div className="mt-4 flex gap-3 rounded-2xl bg-navy-900 p-4"><Button variant="glass">Glass</Button><Button variant="onDark">On dark</Button></div>
          </Block>
          <Block title="Badges & verification">
            <div className="flex flex-wrap gap-2"><Badge>Neutral</Badge><Badge tone="primary">Primary</Badge><Badge tone="success">Success</Badge><Badge tone="warning">Warning</Badge><Badge tone="danger">Danger</Badge><Badge tone="gold">Gold</Badge><Badge tone="outline">Outline</Badge></div>
            <div className="mt-4 flex flex-wrap gap-3">{([1, 2, 3, 4] as const).map((l) => <VerificationBadge key={l} level={l} />)}<VerificationBadge level={3} paused /></div>
          </Block>
          <Block title="Form fields">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company" htmlFor="sg-1" hint="As registered"><Input id="sg-1" placeholder="Demo Supplier SARL" /></Field>
              <Field label="Category" htmlFor="sg-2"><Select id="sg-2"><option>Cocoa</option><option>Coffee</option></Select></Field>
              <Field label="With error" htmlFor="sg-3" error="This field is required"><Input id="sg-3" aria-invalid /></Field>
              <label className="flex items-center gap-3 self-end text-sm"><Checkbox defaultChecked /> I accept the membership rules</label>
              <Field label="Message" htmlFor="sg-4" className="sm:col-span-2"><Textarea id="sg-4" /></Field>
            </div>
          </Block>
          <Block title="Cards, avatar, progress, skeleton">
            <Card><CardHeader><CardTitle>Card title</CardTitle><CardDescription>Card description text.</CardDescription></CardHeader><CardContent><Progress value={62} label="Progress" /></CardContent></Card>
            <div className="mt-4 flex items-center gap-3"><Avatar name="Demo Supplier · Sanaga Cocoa" /><Kbd>⌘K</Kbd><Skeleton className="h-4 flex-1" /></div>
          </Block>
          <Block title="Gate: locked vs unlocked name">
            <p className="text-lg font-bold"><LockedName name={null} lockedLabel={t("gate.locked")} /></p>
            <p className="mt-3 text-lg font-bold"><LockedName name="Demo Supplier · Sanaga Cocoa Cooperative" lockedLabel="" /></p>
          </Block>
          <Block title="Accordion">
            <Accordion items={(t.raw("membership.faq") as [string, string][]).slice(0, 3)} />
          </Block>
          <Block title="Empty state">
            <EmptyState icon={<Lock />} title="Nothing here yet" body="Animated empty state with a pulsing ring." />
          </Block>
          <Block title="Brand">
            <div className="flex flex-wrap items-center gap-6"><Logo /><LogoMark className="size-14" /><div className="w-40"><StaticGlobe label="Static globe fallback" /></div></div>
          </Block>
        </div>
        <div className="mt-6"><StyleguideInteractive /></div>
      </Section>

      <Section tone="surface">
        <SectionHeading eyebrow="Motion" title="Motion presets" sub="150–400 ms for interface motion; consistent easing tokens; transform and opacity only; prefers-reduced-motion swaps motion for simple fades." />
        <div className="mb-8 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm"><tbody className="divide-y divide-border">{motionTokens.map(([k, v, u]) => <tr key={k}><td className="px-4 py-3 font-mono">{k}</td><td className="px-4 py-3 font-mono text-muted-foreground">{v}</td><td className="px-4 py-3">{u}</td></tr>)}</tbody></table>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Block title="Word reveal"><p className="font-display text-3xl font-extrabold"><WordReveal text="Connecting African Businesses to Global Markets" /></p></Block>
          <Block title="Counters"><p className="font-display text-5xl font-extrabold"><Counter to={4} /> · <Counter to={8} /> · <Counter to={2} /></p></Block>
          <Block title="Scroll reveal + stagger">
            <Stagger className="grid grid-cols-3 gap-3">{Array.from({ length: 6 }).map((_, i) => <StaggerItem key={i}><div className="h-16 rounded-xl bg-primary/15" /></StaggerItem>)}</Stagger>
          </Block>
          <Block title="Tilt + glow card">
            <TiltCard className="rounded-2xl"><div className="h-40 overflow-hidden rounded-2xl"><CategoryArt id="coffee" /></div></TiltCard>
          </Block>
          <Block title="Marquee"><Marquee duration={20}>{["Cocoa", "Coffee", "Grains", "Spices", "Shea", "Timber"].map((x) => <Badge key={x} tone="primary" className="px-4 py-2 text-sm">{x}</Badge>)}</Marquee></Block>
          <Block title="Category illustrations"><div className="grid grid-cols-3 gap-2">{["cocoa", "coffee", "grains", "spices", "fruits", "oils", "timber", "textiles", "other"].map((c) => <div key={c} className="aspect-square overflow-hidden rounded-xl"><CategoryArt id={c} /></div>)}</div></Block>
        </div>
        <Reveal className="mt-6"><Block title="Verification progression"><LevelProgression levels={[t.raw("levels.l1"), t.raw("levels.l2"), t.raw("levels.l3"), t.raw("levels.l4")] as [string, string][]} /></Block></Reveal>
      </Section>
    </>
  );
}
