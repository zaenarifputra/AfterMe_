-- ============================================================
-- AfterMe - Supabase Database Schema
-- Jalankan file ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. BUSINESSES
create table if not exists businesses (
  id text primary key,
  slug text unique,
  slug_change_count integer default 0,
  last_slug_changed_at timestamptz,
  name text not null,
  description text,
  image_url text,
  images jsonb default '[]',
  video_url text,
  category text,
  opening_hours text,
  current_number integer default 0,
  total_waiting integer default 0,
  avg_wait_time_per_person integer default 10,
  how_it_works jsonb default '[]',
  key_differentiators jsonb default '[]',
  features jsonb default '[]',
  is_open boolean default true,
  visit_notes text,
  address text,
  notification_settings jsonb default '{"enabled": true, "minutesBefore": 60, "messageTemplate": "Reminder: Your appointment at {business} is at {time}."}',
  created_at timestamptz default now()
);

-- 2. SERVICES
create table if not exists services (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  name text not null,
  price numeric default 0,
  duration integer default 30,
  description text,
  instructions text,
  created_at timestamptz default now()
);

-- 3. REVIEWS
create table if not exists reviews (
  id text primary key,
  service_id text references services(id) on delete cascade,
  user_id uuid,
  user_name text not null,
  rating integer check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz default now()
);

create unique index if not exists reviews_service_user_unique_idx
on reviews(service_id, user_id)
where user_id is not null;

-- 3a. TENANTS & PENDING TENANTS
create table if not exists tenants (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  slug text unique not null,
  domain text unique,
  business_id text,
  owner_id text,
  status text default 'active' check (status in ('active', 'inactive', 'suspended')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table tenants add column if not exists business_id text;
alter table tenants add column if not exists owner_id text;
create unique index if not exists tenants_slug_unique_idx on tenants(slug);
create index if not exists tenants_business_id_idx on tenants(business_id);
create index if not exists tenants_owner_id_idx on tenants(owner_id);

create table if not exists pending_tenants (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  email text unique not null,
  slug text unique not null,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. USERS
create table if not exists users (
  id uuid primary key,
  tenant_id text references tenants(id) on delete set null,
  name text not null,
  email text unique not null,
  password_hash text,
  password_updated_at timestamptz,
  role text default 'user' check (role in ('user', 'owner')),
  created_at timestamptz default now()
);

alter table users add column if not exists password_hash text;
alter table users add column if not exists password_updated_at timestamptz;
alter table users add column if not exists name text;
alter table users add column if not exists email text;
alter table users add column if not exists role text default 'user' check (role in ('user', 'owner'));
alter table users add column if not exists tenant_id text references tenants(id) on delete set null;
update users set name = coalesce(name, email, id::text, 'User') where name is null;
update users set email = coalesce(email, id::text || '@afterme.local') where email is null;
alter table users alter column name set not null;
alter table users alter column email set not null;
create unique index if not exists users_email_unique_idx on users(email);
create index if not exists users_tenant_id_idx on users(tenant_id);
alter table businesses add column if not exists owner_id uuid references users(id) on delete set null;
alter table businesses add column if not exists slug text unique;
alter table businesses add column if not exists slug_change_count integer default 0;
alter table businesses add column if not exists last_slug_changed_at timestamptz;
create unique index if not exists businesses_slug_unique_idx on businesses (slug) where slug is not null;

-- 4a. USER PREFERENCES
create table if not exists user_preferences (
  user_id uuid primary key references users(id) on delete cascade,
  push_enabled boolean default true,
  email_enabled boolean default true,
  location_enabled boolean default true,
  public_profile boolean default false,
  autoplay_video boolean default true,
  theme text default 'system' check (theme in ('light','dark','system')),
  locale text default 'en' check (locale in ('en','id')),
  updated_at timestamptz default now()
);

-- 4b. USER FAVORITES
create table if not exists user_favorites (
  user_id uuid not null references users(id) on delete cascade,
  business_id text not null references businesses(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, business_id)
);

-- 4c. PAYMENT TRANSACTIONS
create table if not exists payment_transactions (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  owner_id uuid references users(id) on delete set null,
  plan_id text not null check (plan_id in ('growth','pro')),
  amount integer not null,
  currency text default 'IDR',
  status text not null default 'pending',
  payment_provider text default 'midtrans',
  payment_type text,
  transaction_time timestamptz,
  fraud_status text,
  snap_token text,
  snap_redirect_url text,
  raw_response jsonb default '{}',
  raw_notification jsonb default '{}',
  settled_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists payment_transactions_business_idx on payment_transactions(business_id);
create index if not exists payment_transactions_owner_idx on payment_transactions(owner_id);

-- 5. QUEUES
create table if not exists queues (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  user_name text not null,
  services jsonb default '[]',
  service_notes jsonb default '{}',
  queue_number integer not null,
  status text default 'waiting' check (status in ('waiting','calling','ongoing','completed','cancelled')),
  called_at timestamptz,
  created_at timestamptz default now()
);

alter table queues add column if not exists called_at timestamptz;

-- 6. APPOINTMENTS
create table if not exists appointments (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  user_name text not null,
  services jsonb default '[]',
  service_notes jsonb default '{}',
  date text not null,
  time text not null,
  status text default 'booked' check (status in ('booked','completed','cancelled')),
  created_at timestamptz default now()
);

-- 7. MESSAGES
create table if not exists messages (
  id text primary key,
  user_id uuid not null references users(id) on delete cascade,
  business_id text references businesses(id) on delete cascade,
  sender text check (sender in ('user','business')),
  text text not null,
  type text default 'chat' check (type in ('chat','notification')),
  related_id text,
  read boolean default false,
  created_at timestamptz default now()
);
-- ============================================================
-- Production note
-- ============================================================
-- File ini hanya membuat struktur database AfterMe.
-- Data users, UMKM/businesses, services/menu, reviews, queues,
-- appointments, messages, payment transactions, dan tenants dibuat
-- realtime oleh aplikasi saat user/owner melakukan aksi di web.