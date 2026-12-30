-- Printsy CMS · eenmalig uitvoeren in Supabase (SQL editor).

-- 1. Tabel met de inhoud van de site (één rij).
create table if not exists public.site (
  id int primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site (id) values (1) on conflict do nothing;

-- 2. Beheerders: zet hier de e-mailadressen die mogen bewerken.
create table if not exists public.admins (email text primary key);
-- insert into public.admins values ('naam@printsy.be');

-- 3. Beveiliging: iedereen mag lezen, alleen beheerders mogen schrijven.
alter table public.site enable row level security;
drop policy if exists "site lezen" on public.site;
create policy "site lezen" on public.site for select using (true);
drop policy if exists "site schrijven" on public.site;
create policy "site schrijven" on public.site for all to authenticated
  using (exists (select 1 from public.admins a where a.email = auth.jwt()->>'email'))
  with check (exists (select 1 from public.admins a where a.email = auth.jwt()->>'email'));
alter table public.admins enable row level security; -- niemand kan deze lijst via de site lezen

-- 4. Opslag voor foto's en video's (publiek leesbaar, alleen beheerders uploaden).
insert into storage.buckets (id, name, public) values ('media','media',true) on conflict do nothing;
drop policy if exists "media uploaden" on storage.objects;
create policy "media uploaden" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and exists (select 1 from public.admins a where a.email = auth.jwt()->>'email'));
drop policy if exists "media overschrijven" on storage.objects;
create policy "media overschrijven" on storage.objects for update to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.admins a where a.email = auth.jwt()->>'email'));

-- 5. Maak de beheerder aan via Authentication > Users > Add user (e-mail + wachtwoord),
--    en zet bij Authentication > Providers "Allow new users to sign up" UIT.
