-- Hardening: closes gaps found by supabase/tests/rls.local.mjs.
-- Members may edit their own profile data, never their status, level or badge.

create or replace function public.guard_company_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for the service role (server code) and scheduled jobs
  if auth.uid() is null or public.has_staff_role('verification_officer') then return new; end if;
  if (new.state, new.verification_level, new.verification_checked_at, new.badge_paused, new.is_demo, new.created_at)
     is distinct from
     (old.state, old.verification_level, old.verification_checked_at, old.badge_paused, old.is_demo, old.created_at) then
    raise exception 'only verification staff can change status, level or badge' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger companies_guard_status before update on companies
  for each row execute function public.guard_company_status();

-- Documents and requests always start unreviewed
drop policy "docs insert" on documents;
create policy "docs insert" on documents for insert
  with check (company_id in (select public.my_company_ids()) and status = 'pending');
drop policy "vr insert" on verification_requests;
create policy "vr insert" on verification_requests for insert
  with check (company_id in (select public.my_company_ids()) and status = 'submitted' and reviewer_id is null and decided_at is null);

-- Messages are written by the server only, so masking and flagging cannot be bypassed
drop policy "msg insert" on messages;

-- RFQ threads: competing suppliers never see each other
create or replace function public.can_see_in_thread(t uuid, c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select c is null
      or c in (select public.my_company_ids())
      or not exists (select 1 from threads th where th.id = t and th.kind = 'rfq')
      or exists (
        select 1 from threads th join rfqs r on r.id = th.rfq_id
        where th.id = t and (r.buyer_company_id = c or r.buyer_company_id in (select public.my_company_ids()))
      );
$$;
drop policy "msg read" on messages;
create policy "msg read" on messages for select using (
  public.is_staff() or (public.is_in_thread(thread_id) and public.can_see_in_thread(thread_id, sender_company_id)));
drop policy "tp read" on thread_participants;
create policy "tp read" on thread_participants for select using (
  public.is_staff() or (public.is_in_thread(thread_id) and public.can_see_in_thread(thread_id, company_id)));

-- Mandates: approved financiers only (deal packs contain KYC data)
create or replace function public.is_approved_financier(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.company_can_trade(c) and exists (select 1 from company_roles where company_id = c and role = 'financier');
$$;
drop policy "mandate own" on finance_mandates;
create policy "mandate read" on finance_mandates for select
  using (financier_company_id in (select public.my_company_ids()) or public.is_staff());
create policy "mandate write" on finance_mandates for all
  using (financier_company_id in (select public.my_company_ids()) and public.is_approved_financier(financier_company_id))
  with check (financier_company_id in (select public.my_company_ids()) and public.is_approved_financier(financier_company_id));

-- Once approved, new trading roles need staff review
drop policy "roles own" on company_roles;
create policy "roles own" on company_roles for insert with check (
  company_id in (select public.my_company_ids())
  and (role = 'trainee' or not exists (select 1 from memberships m where m.company_id = company_roles.company_id and m.approved_at is not null)));

-- Enrolments start empty
drop policy "enrol insert" on enrolments;
create policy "enrol insert" on enrolments for insert with check (profile_id = auth.uid() and progress_pct = 0);

-- Scheduled job only
revoke execute on function public.pause_expired_badges() from public, anon, authenticated;
