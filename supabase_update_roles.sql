-- ============================================================
-- AfterMe - Database Role-Based Auth & Multi-Tenant Migrations
-- Jalankan query SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Tambahkan kolom role ke tabel users (default ke 'user')
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS role text DEFAULT 'user' CHECK (role IN ('user', 'owner'));

-- 2. Tambahkan kolom owner_id ke tabel businesses
ALTER TABLE businesses 
ADD COLUMN IF NOT EXISTS owner_id text REFERENCES users(id) ON DELETE SET NULL;
