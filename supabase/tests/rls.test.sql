-- RLS tests (pgTAP). Run with: supabase test db
-- Proves a member cannot read another company's documents or threads,
-- visitors cannot read supplier companies, and suspended suppliers are not listed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- Test identities
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rls-buyer@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'rls-supplier@test.local'),
  ('33333333-3333-3333-3333-333333333333', 'rls-officer@test.local'),
  ('44444444-4444-4444-4444-444444444444', 'rls-unapproved@test.local');
insert into profiles (id, full_name) values
  ('11111111-1111-1111-1111-111111111111', 'Buyer'), ('22222222-2222-2222-2222-222222222222', 'Supplier'),
  ('44444444-4444-4444-4444-444444444444', 'Unapproved');
insert into profiles (id, full_name, staff_role) values ('33333333-3333-3333-3333-333333333333', 'Officer', 'verification_officer');
insert into company_members (company_id, profile_id) values
  ('00000000-0000-0000-0000-0000000000b1', '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-0000000000a2', '22222222-2222-2222-2222-222222222222'),
  ('00000000-0000-0000-0000-0000000000b2', '44444444-4444-4444-4444-444444444444');

-- ───── Approved buyer ─────
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*) from documents where company_id = '00000000-0000-0000-0000-0000000000a1')::int, 0,
  'buyer cannot read another company''s documents');
select is((select count(*) from threads where id = '00000000-0000-0000-0000-0000000000f1')::int, 1,
  'buyer can read a thread it participates in');
select is((select count(*) from companies where id = '00000000-0000-0000-0000-0000000000a3')::int, 0,
  'suspended supplier is not visible');
select ok((select count(*) from companies where id = '00000000-0000-0000-0000-0000000000a1') = 1,
  'approved buyer can read a listed supplier');

-- ───── Supplier of another company ─────
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*) from documents where company_id = '00000000-0000-0000-0000-0000000000b2')::int, 0,
  'supplier cannot read a buyer''s documents');
select is((select count(*) from finance_mandates)::int, 0, 'supplier cannot read bank mandates');

-- ───── Paid but unapproved buyer ─────
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select is((select count(*) from companies where id = '00000000-0000-0000-0000-0000000000a1')::int, 0,
  'unapproved buyer cannot read full supplier profiles');
select is((select count(*) from threads)::int, 0, 'unapproved buyer sees no other threads');
select throws_ok(
  $$ insert into messages (thread_id, sender_profile_id, body) values ('00000000-0000-0000-0000-0000000000f1', '44444444-4444-4444-4444-444444444444', 'hi') $$,
  '42501', null, 'unapproved buyer cannot post messages');

-- ───── Verification officer ─────
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select ok((select count(*) from documents) >= 3, 'verification officer can read all documents');

select * from finish();
rollback;
