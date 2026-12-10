# ATA Trade Hub

Membership-based B2B trade platform for the **Africa Trade Accelerator (ATA)**, an initiative of
**American Liaison in Africa (ALA)**, Douala, Cameroon. One account joins four pillars:

- **ATA Academy**: cohort export-readiness training ending in the ATA certificate
- **Verified Marketplace**: graded suppliers, product listings, RFQs and quote comparison
- **Trade Services**: freight, inspection, documentation and compliance providers
- **ATA Deal Room**: contracts, milestones, and consented trade-finance requests routed only to matching banks

Built with **Next.js 16 (App Router, TypeScript strict)**, Tailwind CSS v4, Radix primitives (shadcn-style
components), Motion, Lenis, cobe (WebGL globe), next-intl (EN/FR) and Supabase (Postgres, Auth, Storage, Realtime).

---

## Quick start (demo mode, no setup)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase variables the app runs in **demo mode**: an in-memory store
seeded with clearly labelled demo companies (`src/lib/data/seed.ts`), mirrored to `.data/demo-db.json`.
`/login` lists one-click **demo accounts** for every role (buyer, unapproved buyer, supplier, bank,
provider, verification officer, trade desk, admin). The shared demo password is in `seed.ts` (`DEMO_PASSWORD`).

Reset the demo data from **Back office → KPIs → Reset demo data**, or delete `.data/demo-db.json`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests: masking, subscription gate, finance routing |
| `npm run test:e2e` | Playwright end-to-end tests (builds first; see below) |
| `npm run screenshots` | Desktop + mobile screenshots of key screens into `./screenshots` |

## Environment variables

Copy `.env.example` to `.env.local`. Nothing secret is exposed to the client: only `NEXT_PUBLIC_*`
variables reach the browser.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata, sitemap, OG |
| `SESSION_SECRET` | Signs the demo-mode session cookie (required in any deployed environment) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project (turns off demo login) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key |
| `ATA_DEMO_PERSIST` | `false` reseeds on every boot |
| `ATA_DEMO_LOGIN` | `false` hides demo accounts |
| `ATA_E2E` | `1` enables `POST /api/test/reset` (tests only) |
| `PAYMENTS_XAF_PROVIDER`, `FLUTTERWAVE_SECRET_KEY`, `CINETPAY_*`, `STRIPE_SECRET_KEY` | **Test-mode** payment adapters; live keys are rejected |
| `DEEPL_API_KEY` | EN↔FR message translation (stubbed without it) |
| `RESEND_API_KEY` | Email (stubbed without it) |

## Architecture

```
src/
  app/
    (public)/      home, marketplace, suppliers, audiences, academy, deal room, resources, membership, legal, styleguide
    (auth)/        login, signup
    (dashboard)/   onboarding, role dashboards, messages, notifications, settings
    (admin)/       back office (KPIs, queue, members, oversight, reports, finance, content, plans, payments, audit)
    actions/       Server Actions (auth, member, chat, admin, public)
    api/           SSE chat stream, certificate PDF, test reset
  proxy.ts         route protection (Next 16 "proxy", formerly middleware)
  lib/
    domain/        pure business rules + unit tests (masking, access gate, finance matching, types)
    data/          demo store, seed, read model (enforces the subscription gate server-side)
    chat/          messaging service (masking, flags, alerts, audit) + pluggable translator
    payments/      provider interface + Flutterwave / CinetPay / Stripe adapters (test mode)
  components/      ui (tokens-based primitives), motion, brand, layout, market, chat, dashboard, admin
messages/          en.json, fr.json (every string, both languages)
supabase/          migrations (schema + RLS), seed.sql, tests/rls.test.sql (pgTAP)
e2e/               Playwright specs
```

### Business rules and where they live

| Rule | Enforcement |
| --- | --- |
| Payment alone never unlocks trading | `lib/domain/access.ts` `canTrade` (active + paid + staff-approved); RLS `company_can_trade()` |
| Visitors see anonymised suppliers | `lib/data/queries.ts` `toSupplierCard` never sends names to non-traders; RLS `public_supplier_cards` view |
| Level 1 not listed; suspended or paused members hidden | `isListedSupplier`; RLS `supplier_listed()` |
| Expired documents pause the badge | Admin "Run document expiry check"; SQL `pause_expired_badges()` (schedule with pg_cron) |
| Contact details masked until Deal Room | `lib/domain/masking.ts`, applied in `chat/service.ts`; staff see the original |
| Off-platform payment requests | Warns both parties, opens a report, alerts the trade desk |
| Trade-desk banner + staff oversight | Every thread; staff join/warn/freeze/export; each access written to `audit_log` |
| Finance only with consent, only to matching mandates | `lib/domain/finance.ts` `matchMandates`; `requestFinanceAction` |
| Notifications never contain message content | `chat/service.ts` `notify` |
| AGOA status is data, never assumed | `market_access_rules`, editable in Back office → Market access (Cameroon seeded as not eligible) |
| Prices are placeholders | `plans.price_* = null` → "Price to be confirmed"; edit in Back office → Plans |

### Real-time chat

Demo mode uses Server-Sent Events (`/api/threads/[id]/stream`) over an in-process event bus: new messages,
typing indicators, read receipts and freeze events. With Supabase, `messages` and `notifications` are in the
`supabase_realtime` publication; subscribe with `supabase.channel('thread:<id>')`. On serverless hosting
the in-process bus does not span instances, so production should use Supabase Realtime.

## Supabase setup

1. Create a project, then link and push the schema:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push          # applies supabase/migrations
   npx supabase db seed          # or run supabase/seed.sql in the SQL editor
   ```
2. Auth → Providers: enable **Email** and **Google**.
3. Storage: the migration creates the private `documents` bucket; files go under `<company_id>/…`,
   readable only by that company and verification staff.
4. RLS tests: `npx supabase test db` runs `supabase/tests/rls.test.sql` (pgTAP).
5. Schedule `select pause_expired_badges();` daily with pg_cron.

> Status: the Supabase schema, RLS and seed are tested locally (`npm run test:rls`) but not yet applied to a project. The app's data layer currently runs on
> the demo store; switching each read and write to Supabase (`@supabase/ssr` is installed) is the next step
> before production. The demo store mirrors the RLS rules so behaviour is identical.

## Deploying to Vercel

1. Import the repository, framework **Next.js**, root `ata-trade-hub`.
2. Set the environment variables above (at minimum `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`).
3. Demo mode on Vercel keeps data in memory per instance only (the filesystem is read-only): fine for a
   preview, not for production. Configure Supabase for real data.

## Tests

```bash
npm test                         # unit
npx playwright install chromium  # once
npm run test:e2e                 # builds, starts next on :3457 with ATA_E2E=1, runs e2e/
```

The end-to-end suite proves: a visitor sees blurred supplier names; a paid but unapproved buyer cannot
message; an approved buyer can message a verified supplier (delivered live to the supplier); a phone number
typed in chat is masked; staff can view a thread and the access is logged; a suspended supplier disappears
from listings; a finance request reaches only matching banks.

## Member verification process

A level is earned from evidence; staff cannot pick one by hand (`src/lib/domain/verification.ts`).

| Step | Who | What happens |
| --- | --- | --- |
| 1. Sign up | Member | Level 1. Not listed, cannot trade |
| 2. Profile, plan, payment (test mode) | Member | Paid, still locked |
| 3. Upload documents | Member | Business registration, tax ID, proof of address |
| 4. Review each document | Verification officer | `/admin/queue`: accept or reject; "Reject" on the application sends the member a note |
| 5. Approve | Verification officer | Enabled only when the plan is paid and all three documents are accepted → **Level 2**, trading opens |
| 6. Site inspection passed | Verification officer | `/admin/inspections` → **Level 3** |
| 7. Academy modules, then final assessment | Trainee, then officer | `/admin/academy`: staff issue the certificate; trainees cannot certify themselves |
| 8. Certificate + current compliance document | Automatic | → **Level 4** |

Expired documents pause the badge automatically. Every decision is in the audit log. Changing trading roles after approval needs staff.

## Status

| Check | Command | Result |
| --- | --- | --- |
| Unit tests (19) | `npm test` | Pass |
| End-to-end (18): rules, verification journey, accessibility, every screen in EN and FR | `npm run test:e2e` | Pass |
| Row-level security, migrations and seed in an embedded Postgres | `npm run test:rls` | Pass (re-run `supabase test db` on the real project) |
| No horizontal scroll at 360 px | `node scripts/overflow-check.mjs <url>` | Pass |
| Lighthouse mobile | | Accessibility 99–100, Best Practices 100, SEO 100; **Performance 65–78, target 90** |

Not production-ready yet: the app still runs on the demo store (no Supabase), uploaded files are recorded but not
kept (staff see the file name only), emails are not sent, payments are simulated, and some staff and form labels are English-only.

Note: the public route group has no root `loading.tsx` (it is on `/suppliers`, `/academy`, `/resources`, `/deal-room`).
A group-level loading boundary streams a skeleton first, which delayed LCP and made missing pages answer HTTP 200
instead of 404. The other groups keep group-level `loading.tsx`.

## Admin guide (ALA staff)

Sign in with a staff account. The back office lives at `/admin`.

- **Application queue**: review documents (accept/reject each), schedule an inspection, then **Approve**.
  The button stays disabled, with a list of what is missing, until the plan is paid and the evidence is accepted; the member gets a notification and a
  confetti moment on their status page. **Reject** asks the member for more information.
- **Members**: change level or plan, **Suspend** (hidden from listings and chat at once) or **Reactivate**.
- **Inspections**: record outcomes; a pass lifts the company to Level 3.
- **Chat oversight**: every thread, read-only. **Warn** posts a trade-desk notice, **Freeze** stops posting,
  **Export** downloads the full thread as JSON. Flags show why a message was masked. Every view is audited.
- **Reports & complaints**: automatic off-platform alerts and member reports; investigate and close.
- **Mandates & deal packs**: bank mandates and which banks each finance request was routed to.
- **Content**: publish insights (EN/FR), events, webinars and Academy cohorts.
- **Market access**: AGOA / AfCFTA / EU status per country. Never mark a country AGOA-eligible without checking USTR.
- **Plans & prices**: set XAF / USD / EUR prices; empty means "Price to be confirmed".
- **Payments (test mode)** and **Audit log** (admins only).

Roles: **admin** (everything), **verification_officer** (queue, members, inspections),
**trade_desk** (oversight, reports, finance).

## Design system

Tokens are CSS variables in `src/app/globals.css` (primitive → semantic, light and dark). Motion presets
live in `src/components/motion`. Everything is shown on **`/styleguide`**. All motion respects
`prefers-reduced-motion`; the globe falls back to a static SVG on reduced motion, no WebGL, Save-Data
or low-memory devices.
