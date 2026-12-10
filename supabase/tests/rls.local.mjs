// Runs the real migrations + seed in an embedded Postgres (PGlite) and attacks the
// row-level security as different members. No Docker or Supabase project needed.
// Usage: npm run test:rls
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pg = new PGlite({ extensions: { pgcrypto } });

// Minimal stand-ins for what Supabase provides
await pg.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  create publication supabase_realtime;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`);
const dir = path.join(root, "migrations");
for (const f of fs.readdirSync(dir).sort()) await pg.exec(fs.readFileSync(path.join(dir, f), "utf8"));
await pg.exec(fs.readFileSync(path.join(root, "seed.sql"), "utf8"));

const C = (s) => `00000000-0000-0000-0000-0000000000${s}`;
const U = { buyer: 1, supplier: 2, officer: 3, unapproved: 4, cocoa: 5, bank: 6, newbank: 7 };
const uid = (k) => `${String(U[k]).repeat(8)}-1111-1111-1111-111111111111`;
await pg.exec(`
  insert into auth.users (id, email) values ${Object.keys(U).map((k) => `('${uid(k)}', '${k}@t.local')`).join(",")};
  insert into profiles (id, full_name, staff_role) values ${Object.keys(U).map((k) => `('${uid(k)}', '${k}', ${k === "officer" ? "'verification_officer'" : "null"})`).join(",")};
  insert into companies (id, legal_name, display_name, country, state) values ('${C("c9")}', 'New Bank', 'New Bank', 'CM', 'registered');
  insert into company_roles values ('${C("c9")}', 'financier');
  insert into company_members (company_id, profile_id) values
    ('${C("b1")}', '${uid("buyer")}'), ('${C("a2")}', '${uid("supplier")}'), ('${C("b2")}', '${uid("unapproved")}'),
    ('${C("a1")}', '${uid("cocoa")}'), ('${C("c1")}', '${uid("bank")}'), ('${C("c9")}', '${uid("newbank")}');
  insert into rfqs (id, buyer_company_id, category_id, title) values ('${C("d1")}', '${C("b1")}', 'cocoa', 'Beans');
  insert into quotes (rfq_id, supplier_company_id, unit_price) values ('${C("d1")}', '${C("a1")}', 10), ('${C("d1")}', '${C("a2")}', 9);
  insert into threads (id, kind, subject, rfq_id) values ('${C("f2")}', 'rfq', 'RFQ', '${C("d1")}');
  insert into thread_participants (thread_id, company_id) values ('${C("f2")}', '${C("b1")}'), ('${C("f2")}', '${C("a1")}'), ('${C("f2")}', '${C("a2")}');
  insert into messages (thread_id, sender_company_id, body, original_body) values
    ('${C("f2")}', '${C("b1")}', 'hello all', null), ('${C("f2")}', '${C("a1")}', 'my price', '+237 699 12 34 56'), ('${C("f2")}', '${C("a2")}', 'other price', null);
`);

let failed = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) failed++;
  console.log(`${pass ? "ok  " : "FAIL"} ${name}${pass ? "" : `  ${detail}`}`);
};
/** Run SQL as a member; always rolled back. */
async function as(who, sql) {
  let out;
  await pg.transaction(async (tx) => {
    await tx.exec(`set local role ${who ? "authenticated" : "anon"}; select set_config('request.jwt.claims', '${who ? JSON.stringify({ sub: uid(who), role: "authenticated" }) : ""}', true);`);
    try {
      const r = await tx.query(sql);
      out = { rows: r.rows, n: r.affectedRows ?? 0 };
    } catch (e) {
      out = { error: e.message, rows: [], n: 0 };
    }
    await tx.rollback();
  });
  return out;
}
const sees = async (name, who, sql, count) => {
  const r = await as(who, sql);
  ok(name, !r.error && r.rows.length === count, r.error ?? `saw ${r.rows.length}, expected ${count}`);
};
const refused = async (name, who, sql) => {
  const r = await as(who, sql);
  ok(name, Boolean(r.error) || r.n === 0, `${r.n} row(s) changed`);
};
const allowed = async (name, who, sql) => {
  const r = await as(who, sql);
  ok(name, !r.error && r.n > 0, r.error ?? "no rows changed");
};

// Visitors
await sees("visitor: no company rows", null, "select id from companies", 0);
await sees("visitor: anonymised cards only for listed suppliers", null, "select * from public_supplier_cards", 2);
await sees("visitor: no products table", null, "select id from products", 0);
// Documents and threads
await sees("buyer: cannot read another company's documents", "buyer", `select id from documents where company_id = '${C("a1")}'`, 0);
await sees("supplier: reads own documents", "cocoa", "select id from documents", 2);
await sees("officer: reads every document", "officer", "select id from documents", 3);
await sees("buyer: reads own threads", "buyer", "select id from threads", 2);
await sees("other supplier: cannot read a thread it is not in", "cocoa", `select id from threads where id = '${C("f1")}'`, 0);
// Subscription gate
await sees("approved buyer: reads a listed supplier", "buyer", `select id from companies where id = '${C("a1")}'`, 1);
await sees("suspended supplier: invisible", "buyer", `select id from companies where id = '${C("a3")}'`, 0);
await sees("paid but unapproved buyer: no supplier profiles", "unapproved", `select id from companies where id = '${C("a1")}'`, 0);
// RFQ confidentiality
await sees("supplier: sees only its own quote", "supplier", "select id from quotes", 1);
await sees("buyer: compares all quotes", "buyer", "select id from quotes", 2);
await sees("supplier: never reads a competitor's RFQ message", "supplier", `select id from messages where thread_id = '${C("f2")}'`, 2);
await sees("supplier: cannot list competitors in the RFQ", "supplier", `select company_id from thread_participants where thread_id = '${C("f2")}'`, 2);
// Self-promotion
await refused("member: cannot approve its own company", "unapproved", "update companies set state = 'active'");
await refused("member: cannot raise its own level", "supplier", `update companies set verification_level = '4' where id = '${C("a2")}'`);
await refused("member: cannot un-pause or re-date its badge", "supplier", `update companies set verification_checked_at = now() where id = '${C("a2")}'`);
await allowed("member: can edit its own description", "supplier", `update companies set description = 'x' where id = '${C("a2")}'`);
await refused("member: cannot approve its own membership", "unapproved", "update memberships set approved_at = now()");
await refused("member: cannot make itself staff", "buyer", `update profiles set staff_role = 'admin' where id = '${uid("buyer")}'`);
await allowed("member: can rename itself", "buyer", `update profiles set full_name = 'New' where id = '${uid("buyer")}'`);
await refused("member: cannot add a pre-accepted document", "unapproved", `insert into documents (company_id, kind, storage_path, status) values ('${C("b2")}', 'tax_id', 'x', 'accepted')`);
await allowed("member: can add a pending document", "unapproved", `insert into documents (company_id, kind, storage_path) values ('${C("b2")}', 'tax_id', 'x')`);
await allowed("officer: can raise a level", "officer", `update companies set verification_level = '3' where id = '${C("a2")}'`);
// Messaging
await refused("unapproved buyer: cannot post", "unapproved", `insert into messages (thread_id, sender_profile_id, body) values ('${C("f1")}', '${uid("unapproved")}', 'hi')`);
await refused("approved buyer: cannot bypass masking with a direct insert", "buyer", `insert into messages (thread_id, sender_profile_id, body) values ('${C("f1")}', '${uid("buyer")}', '+237 699 12 34 56')`);
ok("member: cannot read unmasked text", Boolean((await as("buyer", "select original_body from messages")).error), "readable");
// Finance
await sees("supplier: cannot read bank mandates", "supplier", "select id from finance_mandates", 0);
await sees("bank: reads only its own mandate", "bank", "select id from finance_mandates", 1);
await refused("unapproved bank: cannot create a mandate", "newbank", `insert into finance_mandates (financier_company_id, min_amount_usd, max_amount_usd) values ('${C("c9")}', 1, 9)`);
await refused("supplier: cannot create a mandate", "supplier", `insert into finance_mandates (financier_company_id, min_amount_usd, max_amount_usd) values ('${C("a2")}', 1, 9)`);
// Staff-only functions and logs
ok("member: cannot write the audit log", Boolean((await as("buyer", "select log_staff_access('x','y','z')")).error), "allowed");
ok("member: cannot run the expiry job", Boolean((await as("buyer", "select pause_expired_badges()")).error), "allowed");
await sees("member: cannot read the audit log", "buyer", "select id from audit_log", 0);
// Expiry
await pg.exec(`update documents set expires_at = current_date - 1 where company_id = '${C("a1")}' and kind = 'certificate'; select pause_expired_badges();`);
await sees("expired document: supplier leaves the public listing", null, "select * from public_supplier_cards", 1);

console.log(failed ? `\n${failed} check(s) failed` : "\nAll row-level security checks passed");
process.exit(failed ? 1 : 0);
