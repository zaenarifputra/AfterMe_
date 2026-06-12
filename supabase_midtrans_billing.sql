-- ============================================================
-- AfterMe - Midtrans billing table
-- Jalankan di Supabase Dashboard > SQL Editor sebelum checkout Midtrans dipakai.
-- ============================================================

create table if not exists payment_transactions (
  id text primary key,
  business_id text references businesses(id) on delete cascade,
  owner_id text references users(id) on delete set null,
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
