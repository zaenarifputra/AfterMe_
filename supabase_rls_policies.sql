-- ============================================================
-- AfterMe - Supabase RLS Policies for Auth + Owner Onboarding
-- Jalankan di Supabase Dashboard > SQL Editor.
-- Ini policy minimal agar user bisa login, profil tersinkron,
-- dan owner bisa membuat bisnis miliknya sendiri.
-- ============================================================

create table if not exists user_preferences (
  user_id text primary key references users(id) on delete cascade,
  push_enabled boolean default true,
  email_enabled boolean default true,
  location_enabled boolean default true,
  public_profile boolean default false,
  autoplay_video boolean default true,
  theme text default 'system' check (theme in ('light','dark','system')),
  locale text default 'en' check (locale in ('en','id')),
  updated_at timestamptz default now()
);

create table if not exists user_favorites (
  user_id text not null references users(id) on delete cascade,
  business_id text not null references businesses(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, business_id)
);

alter table users enable row level security;
alter table businesses enable row level security;
alter table services enable row level security;
alter table reviews enable row level security;
alter table queues enable row level security;
alter table appointments enable row level security;
alter table messages enable row level security;
alter table user_preferences enable row level security;
alter table user_favorites enable row level security;

drop policy if exists "users can read own profile" on users;
create policy "users can read own profile"
on users for select
using (id = auth.uid()::text);

drop policy if exists "users can insert own profile" on users;
create policy "users can insert own profile"
on users for insert
with check (id = auth.uid()::text);

drop policy if exists "users can update own profile" on users;
create policy "users can update own profile"
on users for update
using (id = auth.uid()::text)
with check (id = auth.uid()::text);

drop policy if exists "public can read businesses" on businesses;
create policy "public can read businesses"
on businesses for select
using (true);

drop policy if exists "owners can insert own businesses" on businesses;
create policy "owners can insert own businesses"
on businesses for insert
with check (owner_id = auth.uid()::text);

drop policy if exists "owners can update own businesses" on businesses;
create policy "owners can update own businesses"
on businesses for update
using (owner_id = auth.uid()::text)
with check (owner_id = auth.uid()::text);

drop policy if exists "public can read services" on services;
create policy "public can read services"
on services for select
using (true);

drop policy if exists "owners can manage services" on services;
create policy "owners can manage services"
on services for all
using (
  exists (
    select 1 from businesses
    where businesses.id = services.business_id
      and businesses.owner_id = auth.uid()::text
  )
)
with check (
  exists (
    select 1 from businesses
    where businesses.id = services.business_id
      and businesses.owner_id = auth.uid()::text
  )
);

drop policy if exists "users can manage own preferences" on user_preferences;
create policy "users can manage own preferences"
on user_preferences for all
using (user_id = auth.uid()::text)
with check (user_id = auth.uid()::text);

drop policy if exists "users can manage own favorites" on user_favorites;
create policy "users can manage own favorites"
on user_favorites for all
using (user_id = auth.uid()::text)
with check (user_id = auth.uid()::text);
