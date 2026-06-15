-- ============================================================
-- AfterMe - Database Multi-Tenant Migration
-- Jalankan query SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Create tenants table
CREATE TABLE IF NOT EXISTS tenants (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  domain text UNIQUE,
  business_id text,
  owner_id text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS business_id text;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS owner_id text;

-- 2. Create pending_tenants table
CREATE TABLE IF NOT EXISTS pending_tenants (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. Tambahkan kolom tenant_id ke tabel users jika tabel users sudah ada
DO $$
BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS tenant_id text REFERENCES tenants(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS users_tenant_id_idx ON users(tenant_id);
  ELSE
    RAISE NOTICE 'Table public.users belum ada. Jalankan supabase_schema.sql terlebih dahulu untuk schema utama AfterMe.';
  END IF;
END $$;

-- 3a. Pastikan tabel businesses menyimpan subdomain publik jika tabel businesses sudah ada
DO $$
BEGIN
  IF to_regclass('public.businesses') IS NOT NULL THEN
    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS slug text UNIQUE;
    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS slug_change_count integer DEFAULT 0;
    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS last_slug_changed_at timestamptz;

    IF to_regclass('public.users') IS NOT NULL THEN
      ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES users(id) ON DELETE SET NULL;
    ELSE
      ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_id uuid;
    END IF;

    CREATE UNIQUE INDEX IF NOT EXISTS businesses_slug_unique_idx ON businesses (slug) WHERE slug IS NOT NULL;
  ELSE
    RAISE NOTICE 'Table public.businesses belum ada. Jalankan supabase_schema.sql terlebih dahulu untuk schema utama AfterMe.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS tenants_slug_unique_idx ON tenants (slug);
CREATE INDEX IF NOT EXISTS tenants_business_id_idx ON tenants(business_id);
CREATE INDEX IF NOT EXISTS tenants_owner_id_idx ON tenants(owner_id);

-- 5. Backfill tenants dari bisnis yang sudah punya slug
DO $$
BEGIN
  IF to_regclass('public.businesses') IS NOT NULL THEN
    INSERT INTO tenants (id, name, slug, domain, business_id, owner_id, status, updated_at)
    SELECT
      b.id,
      b.name,
      b.slug,
      b.slug || '.afterme.my.id',
      b.id,
      b.owner_id,
      'active',
      now()
    FROM businesses b
    WHERE b.slug IS NOT NULL
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      slug = EXCLUDED.slug,
      domain = EXCLUDED.domain,
      business_id = EXCLUDED.business_id,
      owner_id = EXCLUDED.owner_id,
      status = 'active',
      updated_at = now();
  END IF;

  IF to_regclass('public.users') IS NOT NULL AND to_regclass('public.businesses') IS NOT NULL THEN
    UPDATE users u
    SET tenant_id = b.id
    FROM businesses b
    WHERE b.owner_id = u.id
      AND b.slug IS NOT NULL
      AND (u.tenant_id IS NULL OR u.tenant_id = b.id);
  END IF;
END $$;

-- ============================================================
-- Row Level Security (RLS) Configuration (Optional)
-- ============================================================
-- Aktifkan RLS jika proyek Anda menggunakan RLS:
-- ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE pending_tenants ENABLE ROW LEVEL SECURITY;

-- Jika RLS aktif, gunakan policy berikut:
-- DROP POLICY IF EXISTS "public can read active tenants" ON tenants;
-- CREATE POLICY "public can read active tenants" ON tenants FOR SELECT USING (status = 'active');

-- DROP POLICY IF EXISTS "anyone can apply for pending tenant" ON pending_tenants;
-- CREATE POLICY "anyone can apply for pending tenant" ON pending_tenants FOR INSERT WITH CHECK (true);

-- Nonaktifkan RLS untuk demo/MVP lokal (sesuai dengan supabase_rls_fix.sql):
ALTER TABLE tenants DISABLE ROW LEVEL SECURITY;
ALTER TABLE pending_tenants DISABLE ROW LEVEL SECURITY;
