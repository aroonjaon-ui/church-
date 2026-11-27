-- Greater Light Mission - Supabase schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to re-run (uses IF NOT EXISTS / ON CONFLICT).

-- Profiles: one row per signed-up user.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz not null default now()
);

-- Only ONE admin may exist at a time, and users cannot promote themselves.
create unique index if not exists glm_one_admin_only
  on public.profiles ((role)) where role = 'admin';
revoke update (role) on public.profiles from authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for accounts created before this schema was first applied.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Sermons (audio lives in Storage; url stored here).
create table if not exists public.sermons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  speaker text not null default '',
  label_date text not null default '',
  length text not null default '',
  tag text not null default 'On Demand' check (tag in ('Live','New Series','On Demand')),
  scripture text not null default '',
  summary text not null default '',
  key_points text[] not null default '{}',
  reflection_questions text[] not null default '{}',
  closing_prayer text not null default '',
  audio_url text,
  image_url text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
-- Safe re-run for databases created before image_url existed.
alter table public.sermons add column if not exists image_url text;

-- Single service row shown on the home page and in the app.
create table if not exists public.service (
  id integer primary key check (id = 1),
  title text not null default 'Sunday Service',
  day_label text not null default 'This Sunday',
  time_label text not null default '10:30 AM',
  location text not null default 'Main Sanctuary',
  note text not null default ''
);
insert into public.service (id) values (1) on conflict (id) do nothing;

-- Events.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  date_label text not null default '',
  icon text not null default '⛪',
  background text not null default '#f9eedd',
  active boolean not null default true,
  sort_order integer not null default 0
);

-- Giving methods: bank accounts and mobile money.
create table if not exists public.giving_methods (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('bank','mobile')),
  label text not null,
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  routing_code text not null default '',
  provider text not null default '',
  mobile_number text not null default '',
  link_url text not null default '',
  notes text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0
);

-- Helper: is the current user an admin? SECURITY DEFINER avoids RLS recursion.
-- Created after the tables so PostgreSQL can validate the SQL body.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Grants: some projects do not apply Supabase's default table grants.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to authenticated;
grant update (email) on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.sermons, public.service, public.events, public.giving_methods to anon;
grant all on public.sermons, public.service, public.events, public.giving_methods
  to authenticated, service_role;

-- Row Level Security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.sermons enable row level security;
alter table public.service enable row level security;
alter table public.events enable row level security;
alter table public.giving_methods enable row level security;

drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "sermons public read" on public.sermons;
create policy "sermons public read" on public.sermons
  for select using (active);
drop policy if exists "sermons admin write" on public.sermons;
create policy "sermons admin write" on public.sermons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "service public read" on public.service;
create policy "service public read" on public.service for select using (true);
drop policy if exists "service admin write" on public.service;
create policy "service admin write" on public.service
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "events public read" on public.events;
create policy "events public read" on public.events for select using (active);
drop policy if exists "events admin write" on public.events;
create policy "events admin write" on public.events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "giving public read" on public.giving_methods;
create policy "giving public read" on public.giving_methods for select using (active);
drop policy if exists "giving admin write" on public.giving_methods;
create policy "giving admin write" on public.giving_methods
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Audio storage bucket (public read, admin write).
insert into storage.buckets (id, name, public)
values ('sermon-audio', 'sermon-audio', true)
on conflict (id) do update set public = true;

drop policy if exists "audio public read" on storage.objects;
create policy "audio public read" on storage.objects
  for select using (bucket_id = 'sermon-audio');
drop policy if exists "audio admin upload" on storage.objects;
create policy "audio admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'sermon-audio' and public.is_admin());
drop policy if exists "audio admin update" on storage.objects;
create policy "audio admin update" on storage.objects
  for update to authenticated using (bucket_id = 'sermon-audio' and public.is_admin());
drop policy if exists "audio admin delete" on storage.objects;
create policy "audio admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'sermon-audio' and public.is_admin());

-- Sermon cover images (public read, admin write).
insert into storage.buckets (id, name, public)
values ('sermon-images', 'sermon-images', true)
on conflict (id) do update set public = true;

drop policy if exists "images public read" on storage.objects;
create policy "images public read" on storage.objects
  for select using (bucket_id = 'sermon-images');
drop policy if exists "images admin upload" on storage.objects;
create policy "images admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'sermon-images' and public.is_admin());
drop policy if exists "images admin update" on storage.objects;
create policy "images admin update" on storage.objects
  for update to authenticated using (bucket_id = 'sermon-images' and public.is_admin());
drop policy if exists "images admin delete" on storage.objects;
create policy "images admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'sermon-images' and public.is_admin());

-- ---------------------------------------------------------------------------
-- AFTER you sign up in the app, make that one account admin by running:
--   update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
-- To transfer admin later, demote first, then promote the new account:
--   update public.profiles set role = 'member' where role = 'admin';
--   update public.profiles set role = 'admin' where email = 'NEW_EMAIL';
-- ---------------------------------------------------------------------------
