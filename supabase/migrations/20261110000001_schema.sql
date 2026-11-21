-- ATA Trade Hub — core schema
-- Every table has row-level security enabled. Helper functions are SECURITY DEFINER
-- so policies can check roles without recursive RLS lookups.

create extension if not exists "pgcrypto";

-- ───────────────────────── Enums ─────────────────────────
create type account_state as enum ('registered', 'pending', 'active', 'suspended');
create type member_role as enum ('supplier', 'local_buyer', 'international_buyer', 'trainee', 'financier', 'service_provider');
create type staff_role as enum ('admin', 'verification_officer', 'trade_desk');
create type verification_level as enum ('1', '2', '3', '4');
create type thread_kind as enum ('inquiry', 'rfq', 'deal_room', 'finance', 'support');
create type message_kind as enum ('text', 'quote', 'sample_request', 'purchase_order', 'document', 'system');
create type finance_instrument as enum ('pre_export', 'invoice_discounting', 'letter_of_credit', 'import_inventory', 'guarantee_insurance');
create type currency_code as enum ('XAF', 'USD', 'EUR');

-- ───────────────────────── Identity ─────────────────────────
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  locale text not null default 'en' check (locale in ('en', 'fr')),
  staff_role staff_role,
  created_at timestamptz not null default now()
);

create table companies (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  display_name text not null,
  country text not null,
  city text,
  description text,
  registration_number text,
  tax_id text,
  monthly_capacity text,
  state account_state not null default 'registered',
  verification_level verification_level not null default '1',
  verification_checked_at timestamptz,
  badge_paused boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table company_members (
  company_id uuid references companies on delete cascade,
  profile_id uuid references profiles on delete cascade,
  is_owner boolean not null default false,
  primary key (company_id, profile_id)
);

create table company_roles (
  company_id uuid references companies on delete cascade,
  role member_role not null,
  primary key (company_id, role)
);

create table plans (
  id text primary key,
  name_en text not null,
  name_fr text not null,
  audience member_role,
  price_xaf numeric, -- null = "Price to be confirmed"
  price_usd numeric,
  price_eur numeric,
  billing_period text not null default 'year',
  features jsonb not null default '[]',
  sort int not null default 0
);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  plan_id text not null references plans,
  paid boolean not null default false,
  approved_by uuid references profiles,
  approved_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Verification ─────────────────────────
create table verification_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  target_level verification_level not null,
  status text not null default 'submitted' check (status in ('submitted', 'in_review', 'approved', 'rejected', 'needs_info')),
  reviewer_id uuid references profiles,
  notes text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  kind text not null, -- business_registration, tax_id, proof_of_address, certificate, compliance
  storage_path text not null, -- private bucket "documents"
  expires_at date,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'expired')),
  uploaded_by uuid references profiles,
  created_at timestamptz not null default now()
);

create table inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  scheduled_for timestamptz not null,
  inspector_id uuid references profiles,
  outcome text check (outcome in ('passed', 'failed', 'rescheduled')),
  report text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Marketplace ─────────────────────────
create table categories (
  id text primary key,
  name_en text not null,
  name_fr text not null,
  hs_chapter text,
  sort int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  category_id text not null references categories,
  name text not null,
  description text,
  origin_country text not null,
  hs_code text,
  available_volume text,
  moq text,
  certifications text[] not null default '{}',
  images text[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table rfqs (
  id uuid primary key default gen_random_uuid(),
  buyer_company_id uuid not null references companies on delete cascade,
  category_id text references categories,
  title text not null,
  details text,
  quantity text,
  incoterm text,
  destination text,
  closes_at date,
  status text not null default 'open' check (status in ('open', 'closed', 'awarded')),
  created_at timestamptz not null default now()
);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references rfqs on delete cascade,
  supplier_company_id uuid not null references companies on delete cascade,
  unit_price numeric,
  currency currency_code not null default 'USD',
  incoterm text,
  lead_time_days int,
  notes text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Messaging ─────────────────────────
create table threads (
  id uuid primary key default gen_random_uuid(),
  kind thread_kind not null,
  subject text not null,
  rfq_id uuid references rfqs,
  frozen boolean not null default false,
  created_by uuid references profiles,
  created_at timestamptz not null default now()
);

create table thread_participants (
  thread_id uuid references threads on delete cascade,
  company_id uuid references companies on delete cascade,
  last_read_at timestamptz,
  primary key (thread_id, company_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references threads on delete cascade,
  sender_profile_id uuid references profiles,
  sender_company_id uuid references companies,
  kind message_kind not null default 'text',
  body text not null default '',          -- masked text shown to the counterparty
  original_body text,                     -- unmasked text, staff-only (see view below)
  payload jsonb,                          -- structured card data
  attachments jsonb not null default '[]',
  lang text,
  created_at timestamptz not null default now()
);

create table message_flags (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages on delete cascade,
  reason text not null, -- phone, email, whatsapp, bank_details, off_platform_payment
  created_at timestamptz not null default now(),
  resolved_by uuid references profiles,
  resolved_at timestamptz
);

-- ───────────────────────── Deal Room & finance ─────────────────────────
create table deal_rooms (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null unique references threads on delete cascade,
  buyer_company_id uuid not null references companies,
  supplier_company_id uuid not null references companies,
  contract_value numeric,
  currency currency_code not null default 'USD',
  stage text not null default 'negotiation',
  created_at timestamptz not null default now()
);

create table milestones (
  id uuid primary key default gen_random_uuid(),
  deal_room_id uuid not null references deal_rooms on delete cascade,
  label text not null,
  due_on date,
  done_at timestamptz,
  sort int not null default 0
);

create table finance_mandates (
  id uuid primary key default gen_random_uuid(),
  financier_company_id uuid not null references companies on delete cascade,
  min_amount_usd numeric not null,
  max_amount_usd numeric not null,
  sectors text[] not null default '{}',     -- category ids
  countries text[] not null default '{}',   -- ISO-2
  instruments finance_instrument[] not null default '{}',
  min_verification_level verification_level not null default '3',
  requires_ata_certificate boolean not null default false,
  risk_notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table finance_requests (
  id uuid primary key default gen_random_uuid(),
  deal_room_id uuid references deal_rooms,
  requester_company_id uuid not null references companies on delete cascade,
  instrument finance_instrument not null,
  amount_usd numeric not null,
  sector text not null,
  country text not null,
  consent_given_at timestamptz not null,   -- no consent, no request
  deal_pack jsonb not null,
  created_at timestamptz not null default now()
);

-- Which mandates a request was routed to (only matches are inserted).
create table finance_request_recipients (
  request_id uuid references finance_requests on delete cascade,
  mandate_id uuid references finance_mandates on delete cascade,
  financier_company_id uuid not null references companies,
  primary key (request_id, mandate_id)
);

create table finance_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references finance_requests on delete cascade,
  financier_company_id uuid not null references companies,
  amount_usd numeric not null,
  rate_pct numeric,
  tenor_days int,
  terms text,
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Services ─────────────────────────
create table service_providers (
  company_id uuid primary key references companies on delete cascade,
  modes text[] not null default '{}', -- road, rail, ocean, air, inspection, documentation, compliance
  coverage text[] not null default '{}'
);

create table service_requests (
  id uuid primary key default gen_random_uuid(),
  provider_company_id uuid not null references companies,
  requester_company_id uuid not null references companies,
  mode text not null,
  details text,
  status text not null default 'requested' check (status in ('requested', 'quoted', 'booked', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Academy ─────────────────────────
create table academy_cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date not null,
  ends_on date not null,
  format text not null default 'hybrid',
  seats int not null default 30,
  price_xaf numeric,
  created_at timestamptz not null default now()
);

create table academy_modules (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid references academy_cohorts on delete cascade,
  title_en text not null,
  title_fr text not null,
  sort int not null default 0,
  live_session_at timestamptz
);

create table enrolments (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references academy_cohorts on delete cascade,
  profile_id uuid not null references profiles on delete cascade,
  company_id uuid references companies,
  progress_pct int not null default 0,
  created_at timestamptz not null default now(),
  unique (cohort_id, profile_id)
);

create table certificates (
  id uuid primary key default gen_random_uuid(),
  enrolment_id uuid not null references enrolments on delete cascade,
  company_id uuid references companies,
  serial text not null unique,
  issued_at timestamptz not null default now()
);

-- ───────────────────────── Content ─────────────────────────
create table market_access_rules (
  country text primary key, -- ISO-2
  country_name text not null,
  agoa_status text not null check (agoa_status in ('eligible', 'not_eligible', 'under_review', 'not_applicable')),
  afcfta_status text not null check (afcfta_status in ('trading', 'ratified', 'signed', 'not_signed')),
  eu_scheme text, -- 'EPA', 'EBA', 'GSP', 'GSP+', null
  notes text,
  source_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid references profiles
);

create table articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kind text not null default 'insight',
  title_en text not null,
  title_fr text not null,
  summary_en text,
  summary_fr text,
  body_en text,
  body_fr text,
  published_at timestamptz
);

create table events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('event', 'webinar', 'cohort')),
  title_en text not null,
  title_fr text not null,
  starts_at timestamptz not null,
  location text
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade,
  kind text not null,
  title text not null, -- never contains message content
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_profile_id uuid references profiles,
  subject_company_id uuid references companies,
  thread_id uuid references threads,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'closed')),
  created_at timestamptz not null default now()
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_profile_id uuid references profiles,
  action text not null, -- thread.view, thread.freeze, member.approve, ...
  target_type text not null,
  target_id text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  membership_id uuid references memberships,
  provider text not null check (provider in ('flutterwave', 'cinetpay', 'stripe')),
  provider_ref text,
  amount numeric not null,
  currency currency_code not null,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  test_mode boolean not null default true check (test_mode), -- live payments are not allowed
  created_at timestamptz not null default now()
);

-- ───────────────────────── Helper functions ─────────────────────────
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and staff_role is not null);
$$;

create or replace function public.has_staff_role(r staff_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and (staff_role = r or staff_role = 'admin'));
$$;

create or replace function public.my_company_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select company_id from company_members where profile_id = auth.uid();
$$;

create or replace function public.is_in_thread(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from thread_participants tp
    where tp.thread_id = t and tp.company_id in (select public.my_company_ids())
  );
$$;

-- Trading access: active + paid + staff-approved membership. Payment alone is not enough.
create or replace function public.company_can_trade(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from companies co
    join memberships m on m.company_id = co.id
    where co.id = c and co.state = 'active'
      and m.paid and m.approved_at is not null
      and (m.ends_at is null or m.ends_at > now())
  );
$$;

create or replace function public.i_can_trade() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.my_company_ids() id where public.company_can_trade(id));
$$;

-- Supplier visible in the marketplace: active, level >= 2, badge not paused.
create or replace function public.supplier_listed(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from companies co join company_roles r on r.company_id = co.id and r.role = 'supplier'
    where co.id = c and co.state = 'active' and co.verification_level >= '2' and not co.badge_paused
  );
$$;

-- Anonymised supplier cards for visitors: no name, no contacts.
create or replace view public_supplier_cards with (security_invoker = false) as
  select co.id, co.country, co.verification_level, co.verification_checked_at, co.monthly_capacity,
         array(select distinct p.category_id from products p where p.company_id = co.id and p.published) as categories,
         co.is_demo
  from companies co
  where public.supplier_listed(co.id);

-- ───────────────────────── RLS ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles','companies','company_members','company_roles','plans','memberships',
    'verification_requests','documents','inspections','categories','products','rfqs','quotes','threads',
    'thread_participants','messages','message_flags','deal_rooms','milestones','finance_mandates',
    'finance_requests','finance_request_recipients','finance_offers','service_providers','service_requests',
    'academy_cohorts','academy_modules','enrolments','certificates','market_access_rules','articles','events',
    'notifications','reports','audit_log','payments']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- Public reference data
create policy "read plans" on plans for select using (true);
create policy "admin plans" on plans for all using (public.has_staff_role('admin'));
create policy "read categories" on categories for select using (true);
create policy "admin categories" on categories for all using (public.has_staff_role('admin'));
create policy "read market rules" on market_access_rules for select using (true);
create policy "admin market rules" on market_access_rules for all using (public.has_staff_role('admin'));
create policy "read articles" on articles for select using (published_at is not null or public.is_staff());
create policy "admin articles" on articles for all using (public.has_staff_role('admin'));
create policy "read events" on events for select using (true);
create policy "admin events" on events for all using (public.has_staff_role('admin'));
create policy "read cohorts" on academy_cohorts for select using (true);
create policy "admin cohorts" on academy_cohorts for all using (public.has_staff_role('admin'));
create policy "read modules" on academy_modules for select using (true);
create policy "admin modules" on academy_modules for all using (public.has_staff_role('admin'));

-- Profiles
create policy "own profile" on profiles for select using (id = auth.uid() or public.is_staff());
create policy "update own profile" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and staff_role is not distinct from (select staff_role from profiles where id = auth.uid()));

-- Companies: members see their own; trading members see listed suppliers in full; staff see all.
create policy "company read" on companies for select using (
  id in (select public.my_company_ids())
  or public.is_staff()
  or (public.i_can_trade() and public.supplier_listed(id))
);
create policy "company update own" on companies for update using (id in (select public.my_company_ids()))
  with check (id in (select public.my_company_ids()));
create policy "company staff" on companies for all using (public.has_staff_role('verification_officer'));

create policy "members read" on company_members for select using (company_id in (select public.my_company_ids()) or public.is_staff());
create policy "roles read" on company_roles for select using (true);
create policy "roles own" on company_roles for insert with check (company_id in (select public.my_company_ids()));

create policy "membership read" on memberships for select using (company_id in (select public.my_company_ids()) or public.is_staff());
create policy "membership staff" on memberships for all using (public.has_staff_role('verification_officer'));

-- Documents: owner company + verification staff only
create policy "docs read" on documents for select using (company_id in (select public.my_company_ids()) or public.has_staff_role('verification_officer'));
create policy "docs insert" on documents for insert with check (company_id in (select public.my_company_ids()));
create policy "docs staff" on documents for update using (public.has_staff_role('verification_officer'));

create policy "vr read" on verification_requests for select using (company_id in (select public.my_company_ids()) or public.is_staff());
create policy "vr insert" on verification_requests for insert with check (company_id in (select public.my_company_ids()));
create policy "vr staff" on verification_requests for update using (public.has_staff_role('verification_officer'));
create policy "insp read" on inspections for select using (company_id in (select public.my_company_ids()) or public.is_staff());
create policy "insp staff" on inspections for all using (public.has_staff_role('verification_officer'));

-- Products: owners manage; traders read listed suppliers' products; visitors use the anonymised view.
create policy "products read" on products for select using (
  company_id in (select public.my_company_ids()) or public.is_staff()
  or (published and public.i_can_trade() and public.supplier_listed(company_id))
);
create policy "products write" on products for all using (company_id in (select public.my_company_ids()))
  with check (company_id in (select public.my_company_ids()) and public.supplier_listed(company_id));

create policy "rfq read" on rfqs for select using (buyer_company_id in (select public.my_company_ids()) or public.is_staff() or (public.i_can_trade() and status = 'open'));
create policy "rfq write" on rfqs for all using (buyer_company_id in (select public.my_company_ids()) and public.i_can_trade());
create policy "quote read" on quotes for select using (
  supplier_company_id in (select public.my_company_ids()) or public.is_staff()
  or rfq_id in (select id from rfqs where buyer_company_id in (select public.my_company_ids()))
);
create policy "quote write" on quotes for insert with check (supplier_company_id in (select public.my_company_ids()) and public.i_can_trade());

-- Threads & messages: participants and staff. Staff reads are logged by the app via log_staff_access().
create policy "thread read" on threads for select using (public.is_in_thread(id) or public.is_staff());
create policy "thread staff" on threads for update using (public.has_staff_role('trade_desk'));
create policy "tp read" on thread_participants for select using (public.is_in_thread(thread_id) or public.is_staff());
create policy "msg read" on messages for select using (public.is_in_thread(thread_id) or public.is_staff());
create policy "msg insert" on messages for insert with check (
  public.is_in_thread(thread_id)
  and sender_profile_id = auth.uid()
  and public.i_can_trade()
  and not exists (select 1 from threads where id = thread_id and frozen)
);
create policy "flags staff" on message_flags for all using (public.is_staff());

-- Original (unmasked) bodies are only available to staff (via the service role / staff RPC).
-- Supabase grants table-wide SELECT by default, so replace it with a column list.
revoke select on messages from authenticated, anon;
grant select (id, thread_id, sender_profile_id, sender_company_id, kind, body, payload, attachments, lang, created_at) on messages to authenticated;

create or replace function public.staff_message_originals(p_thread uuid)
returns table (id uuid, original_body text) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'staff only'; end if;
  perform public.log_staff_access('thread.view_originals', 'thread', p_thread::text);
  return query select m.id, m.original_body from messages m where m.thread_id = p_thread;
end $$;

create policy "deal read" on deal_rooms for select using (public.is_in_thread(thread_id) or public.is_staff());
create policy "milestones read" on milestones for select using (
  deal_room_id in (select id from deal_rooms where public.is_in_thread(thread_id)) or public.is_staff());

-- Finance: requester, matched financiers, staff
create policy "mandate own" on finance_mandates for all using (financier_company_id in (select public.my_company_ids()) or public.is_staff());
create policy "freq read" on finance_requests for select using (
  requester_company_id in (select public.my_company_ids()) or public.is_staff()
  or id in (select request_id from finance_request_recipients where financier_company_id in (select public.my_company_ids()))
);
create policy "frr read" on finance_request_recipients for select using (financier_company_id in (select public.my_company_ids()) or public.is_staff());
create policy "offer read" on finance_offers for select using (
  financier_company_id in (select public.my_company_ids()) or public.is_staff()
  or request_id in (select id from finance_requests where requester_company_id in (select public.my_company_ids()))
);
create policy "offer insert" on finance_offers for insert with check (
  financier_company_id in (select public.my_company_ids())
  and request_id in (select request_id from finance_request_recipients where financier_company_id = finance_offers.financier_company_id)
);

create policy "sp read" on service_providers for select using (true);
create policy "sp own" on service_providers for all using (company_id in (select public.my_company_ids()));
create policy "sr read" on service_requests for select using (
  provider_company_id in (select public.my_company_ids()) or requester_company_id in (select public.my_company_ids()) or public.is_staff());

create policy "enrol own" on enrolments for select using (profile_id = auth.uid() or public.is_staff());
create policy "enrol insert" on enrolments for insert with check (profile_id = auth.uid());
create policy "cert read" on certificates for select using (true); -- certificates are public proof
create policy "notif own" on notifications for all using (profile_id = auth.uid());
create policy "report insert" on reports for insert with check (reporter_profile_id = auth.uid());
create policy "report staff" on reports for all using (public.is_staff());
create policy "audit staff read" on audit_log for select using (public.has_staff_role('admin'));
create policy "payments read" on payments for select using (company_id in (select public.my_company_ids()) or public.is_staff());

-- Audit helper: staff opening a thread writes an audit row (called from the app).
create or replace function public.log_staff_access(p_action text, p_target_type text, p_target_id text, p_meta jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'staff only'; end if;
  insert into audit_log (actor_profile_id, action, target_type, target_id, meta)
  values (auth.uid(), p_action, p_target_type, p_target_id, p_meta);
end $$;

-- Expired documents pause the badge
create or replace function public.pause_expired_badges() returns void
language sql security definer set search_path = public as $$
  update documents set status = 'expired' where expires_at < current_date and status = 'accepted';
  update companies c set badge_paused = true
   where exists (select 1 from documents d where d.company_id = c.id and d.status = 'expired');
$$;

-- Storage: private documents bucket, owner + verification staff
insert into storage.buckets (id, name, public) values ('documents', 'documents', false) on conflict do nothing;
create policy "doc objects read" on storage.objects for select using (
  bucket_id = 'documents' and (
    (storage.foldername(name))[1]::uuid in (select public.my_company_ids())
    or public.has_staff_role('verification_officer')
  )
);
create policy "doc objects write" on storage.objects for insert with check (
  bucket_id = 'documents' and (storage.foldername(name))[1]::uuid in (select public.my_company_ids())
);

-- Realtime for chat and notifications
alter publication supabase_realtime add table messages, notifications;
