-- ATA Trade Hub — demo seed for Supabase (clearly labelled "Demo"). Dates are relative to now().
-- Companies, products and threads are seeded here. Demo sign-in accounts are created in the
-- Supabase dashboard (Authentication → Users) and linked through `profiles` + `company_members`;
-- supabase/tests/rls.test.sql shows the exact inserts.

insert into plans (id, name_en, name_fr, audience, price_xaf, price_usd, price_eur, billing_period, sort) values
  ('visitor', 'Free Visitor', 'Visiteur gratuit', null, 0, 0, 0, 'free', 1),
  ('registered', 'Registered / Pending', 'Inscrit / en attente', null, 0, 0, 0, 'free', 2),
  ('supplier_basic', 'Supplier Basic', 'Fournisseur Basic', 'supplier', null, null, null, 'year', 3),
  ('supplier_premium', 'Supplier Premium · ATA-certified', 'Fournisseur Premium · certifié ATA', 'supplier', null, null, null, 'year', 4),
  ('buyer_standard', 'Buyer Standard', 'Acheteur Standard', 'local_buyer', null, null, null, 'year', 5),
  ('buyer_international', 'Buyer International', 'Acheteur International', 'international_buyer', null, null, null, 'year', 6),
  ('financier', 'Bank / Financier', 'Banque / financeur', 'financier', null, null, null, 'year', 7),
  ('service_provider', 'Service Provider', 'Prestataire de services', 'service_provider', null, null, null, 'year', 8)
on conflict (id) do nothing;

insert into categories (id, name_en, name_fr, hs_chapter, sort) values
  ('cocoa', 'Cocoa', 'Cacao', '18', 1), ('coffee', 'Coffee', 'Café', '09', 2), ('grains', 'Grains & Cereals', 'Céréales', '10', 3),
  ('spices', 'Spices', 'Épices', '09', 4), ('fruits', 'Fruits & Vegetables', 'Fruits et légumes', '08', 5), ('oils', 'Edible Oils', 'Huiles alimentaires', '15', 6),
  ('timber', 'Timber', 'Bois', '44', 7), ('textiles', 'Textiles', 'Textiles', '52', 8), ('other', 'Other Exports', 'Autres exportations', null, 9)
on conflict (id) do nothing;

-- Companies (fixed UUIDs so the RLS tests can reference them)
insert into companies (id, legal_name, display_name, country, city, state, verification_level, verification_checked_at, monthly_capacity, is_demo) values
  ('00000000-0000-0000-0000-0000000000a1', 'Demo Supplier · Sanaga Cocoa Cooperative', 'Demo Supplier · Sanaga Cocoa Cooperative', 'CM', 'Ebolowa', 'active', '4', now() - interval '12 days', '450 MT / month', true),
  ('00000000-0000-0000-0000-0000000000a2', 'Demo Supplier · Volta Highlands Coffee', 'Demo Supplier · Volta Highlands Coffee', 'GH', 'Ho', 'active', '3', now() - interval '30 days', '35 MT / month', true),
  ('00000000-0000-0000-0000-0000000000a3', 'Demo Supplier · Suspended Example Ltd', 'Demo Supplier · Suspended Example Ltd', 'CM', 'Yaoundé', 'suspended', '2', null, null, true),
  ('00000000-0000-0000-0000-0000000000b1', 'Demo Buyer · Hudson Fine Foods Import', 'Demo Buyer · Hudson Fine Foods Import', 'US', 'Newark, NJ', 'active', '2', now() - interval '22 days', null, true),
  ('00000000-0000-0000-0000-0000000000b2', 'Demo Buyer · Paid, Not Yet Approved', 'Demo Buyer · Paid, Not Yet Approved', 'FR', 'Marseille', 'pending', '1', null, null, true),
  ('00000000-0000-0000-0000-0000000000c1', 'Demo Bank · Central African Trade Bank', 'Demo Bank · Central African Trade Bank', 'CM', 'Douala', 'active', '2', now() - interval '50 days', null, true),
  ('00000000-0000-0000-0000-0000000000c2', 'Demo Fund · Atlantic Export Finance', 'Demo Fund · Atlantic Export Finance', 'US', 'Washington, DC', 'active', '2', now() - interval '50 days', null, true)
on conflict (id) do nothing;

insert into company_roles (company_id, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'supplier'), ('00000000-0000-0000-0000-0000000000a1', 'trainee'),
  ('00000000-0000-0000-0000-0000000000a2', 'supplier'), ('00000000-0000-0000-0000-0000000000a3', 'supplier'),
  ('00000000-0000-0000-0000-0000000000b1', 'international_buyer'), ('00000000-0000-0000-0000-0000000000b2', 'international_buyer'),
  ('00000000-0000-0000-0000-0000000000c1', 'financier'), ('00000000-0000-0000-0000-0000000000c2', 'financier')
on conflict do nothing;

insert into memberships (company_id, plan_id, paid, approved_at, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'supplier_premium', true, now() - interval '150 days', now() - interval '150 days', now() + interval '215 days'),
  ('00000000-0000-0000-0000-0000000000a2', 'supplier_basic', true, now() - interval '150 days', now() - interval '150 days', now() + interval '215 days'),
  ('00000000-0000-0000-0000-0000000000b1', 'buyer_international', true, now() - interval '150 days', now() - interval '150 days', now() + interval '215 days'),
  ('00000000-0000-0000-0000-0000000000b2', 'buyer_international', true, null, null, null), -- paid, NOT approved
  ('00000000-0000-0000-0000-0000000000c1', 'financier', true, now() - interval '150 days', now() - interval '150 days', now() + interval '215 days'),
  ('00000000-0000-0000-0000-0000000000c2', 'financier', true, now() - interval '150 days', now() - interval '150 days', now() + interval '215 days');

insert into products (company_id, category_id, name, description, origin_country, hs_code, available_volume, moq, certifications) values
  ('00000000-0000-0000-0000-0000000000a1', 'cocoa', 'Fermented cocoa beans, Grade I', 'Main-crop beans, box fermented.', 'CM', '1801.00', '450 MT / month', '25 MT', '{Rainforest Alliance}'),
  ('00000000-0000-0000-0000-0000000000a2', 'coffee', 'Washed robusta, screen 16+', 'Fully washed, traceable to station.', 'GH', '0901.11', '35 MT / month', '19.2 MT', '{Fairtrade}'),
  ('00000000-0000-0000-0000-0000000000a3', 'cocoa', 'Suspended listing (never visible)', '', 'CM', '1801.00', '—', '—', '{}');

insert into documents (company_id, kind, storage_path, expires_at, status) values
  ('00000000-0000-0000-0000-0000000000a1', 'business_registration', '00000000-0000-0000-0000-0000000000a1/rccm-demo.pdf', null, 'accepted'),
  ('00000000-0000-0000-0000-0000000000a1', 'certificate', '00000000-0000-0000-0000-0000000000a1/phyto-demo.pdf', current_date + 24, 'accepted'),
  ('00000000-0000-0000-0000-0000000000b2', 'business_registration', '00000000-0000-0000-0000-0000000000b2/kbis-demo.pdf', null, 'pending');

insert into threads (id, kind, subject) values
  ('00000000-0000-0000-0000-0000000000f1', 'inquiry', 'Washed robusta — lot availability');
insert into thread_participants (thread_id, company_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a2');

insert into finance_mandates (financier_company_id, min_amount_usd, max_amount_usd, sectors, countries, instruments, min_verification_level, requires_ata_certificate) values
  ('00000000-0000-0000-0000-0000000000c1', 20000, 500000, '{cocoa,coffee,grains,oils}', '{CM,CI,GH}', '{pre_export,invoice_discounting}', '3', false),
  ('00000000-0000-0000-0000-0000000000c2', 100000, 2000000, '{}', '{}', '{letter_of_credit,guarantee_insurance,invoice_discounting}', '4', true);

insert into market_access_rules (country, country_name, agoa_status, afcfta_status, eu_scheme, notes) values
  ('CM', 'Cameroon', 'not_eligible', 'ratified', 'EPA', 'Not AGOA-eligible since 1 January 2020. Admins update this if the status changes.'),
  ('GH', 'Ghana', 'eligible', 'trading', 'EPA', 'Check the current AGOA authorisation before shipping.'),
  ('CI', 'Côte d''Ivoire', 'eligible', 'trading', 'EPA', 'Check the current AGOA authorisation before shipping.'),
  ('KE', 'Kenya', 'eligible', 'trading', 'EPA', 'Check the current AGOA authorisation before shipping.'),
  ('ET', 'Ethiopia', 'not_eligible', 'ratified', 'EBA', 'Removed from AGOA eligibility in January 2022.'),
  ('UG', 'Uganda', 'not_eligible', 'ratified', 'EBA', 'Removed from AGOA eligibility in January 2024.')
on conflict (country) do nothing;

insert into academy_cohorts (name, starts_on, ends_on, format, seats) values
  ('Demo Cohort — Export Readiness', current_date + 38, current_date + 108, 'Douala & online', 30);

insert into events (kind, title_en, title_fr, starts_at, location) values
  ('webinar', 'Demo webinar: Selling to US specialty food buyers', 'Webinaire démo : vendre aux acheteurs américains', now() + interval '12 days', 'Online'),
  ('event', 'Demo event: Douala export clinic', 'Événement démo : clinique export de Douala', now() + interval '26 days', 'Douala, Cameroon');
