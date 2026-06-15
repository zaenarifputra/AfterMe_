-- ============================================================
-- AfterMe - UUID Type Fix for Existing Supabase Databases
-- Jalankan file ini kalau muncul error:
-- foreign key ... incompatible types: text and uuid
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Lengkapi public.users yang mungkin sudah terlanjur dibuat sebagian.
DO $$
BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    ALTER TABLE users ADD COLUMN IF NOT EXISTS name text;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email text;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_updated_at timestamptz;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

    UPDATE users
    SET name = COALESCE(name, email, id::text, 'User')
    WHERE name IS NULL;

    UPDATE users
    SET email = COALESCE(email, id::text || '@afterme.local')
    WHERE email IS NULL;

    ALTER TABLE users ALTER COLUMN name SET NOT NULL;
    ALTER TABLE users ALTER COLUMN email SET NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx ON users(email);
  END IF;
END $$;

-- Pastikan data review seed lama yang memakai user_id seperti 'u1' tidak menghalangi konversi UUID.
DO $$
BEGIN
  IF to_regclass('public.reviews') IS NOT NULL THEN
    DELETE FROM reviews
    WHERE user_id IS NOT NULL
      AND user_id::text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
  END IF;
END $$;

-- Lepas semua policy AfterMe dulu. Beberapa policy di tabel lain
-- bisa melakukan subquery ke businesses.owner_id, sehingga tetap
-- mengunci ALTER COLUMN walaupun policy di businesses sudah dilepas.
DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'users',
        'businesses',
        'services',
        'reviews',
        'queues',
        'appointments',
        'messages',
        'user_favorites',
        'user_preferences',
        'payment_transactions',
        'tenants',
        'pending_tenants'
      )
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  END LOOP;
END $$;

-- Lepas FK yang bergantung ke users.id, lalu pastikan users.id bertipe uuid.
DO $$
BEGIN
  IF to_regclass('public.businesses') IS NOT NULL THEN
    ALTER TABLE businesses DROP CONSTRAINT IF EXISTS businesses_owner_id_fkey;
  END IF;

  IF to_regclass('public.payment_transactions') IS NOT NULL THEN
    ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_owner_id_fkey;
  END IF;

  IF to_regclass('public.reviews') IS NOT NULL THEN
    ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
  END IF;

  IF to_regclass('public.queues') IS NOT NULL THEN
    ALTER TABLE queues DROP CONSTRAINT IF EXISTS queues_user_id_fkey;
  END IF;

  IF to_regclass('public.appointments') IS NOT NULL THEN
    ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_user_id_fkey;
  END IF;

  IF to_regclass('public.messages') IS NOT NULL THEN
    ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_user_id_fkey;
  END IF;

  IF to_regclass('public.user_preferences') IS NOT NULL THEN
    ALTER TABLE user_preferences DROP CONSTRAINT IF EXISTS user_preferences_user_id_fkey;
  END IF;

  IF to_regclass('public.user_favorites') IS NOT NULL THEN
    ALTER TABLE user_favorites DROP CONSTRAINT IF EXISTS user_favorites_user_id_fkey;
  END IF;

  IF to_regclass('public.users') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'id'
        AND data_type <> 'uuid'
    ) THEN
    ALTER TABLE users
      ALTER COLUMN id TYPE uuid
      USING CASE
        WHEN id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          THEN id::text::uuid
        ELSE gen_random_uuid()
      END;
  END IF;
END $$;

-- businesses.owner_id harus sama tipe dengan users.id/auth uid, yaitu uuid.
DO $$
BEGIN
  IF to_regclass('public.businesses') IS NOT NULL THEN
    ALTER TABLE businesses DROP CONSTRAINT IF EXISTS businesses_owner_id_fkey;
    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_id uuid;
    ALTER TABLE businesses ALTER COLUMN owner_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'businesses'
        AND column_name = 'owner_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE businesses
        ALTER COLUMN owner_id TYPE uuid
        USING CASE
          WHEN owner_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN owner_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'businesses_owner_id_fkey') THEN
      UPDATE businesses
      SET owner_id = NULL
      WHERE owner_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = businesses.owner_id);

      ALTER TABLE businesses
        ADD CONSTRAINT businesses_owner_id_fkey
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;

    ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
    EXECUTE 'CREATE POLICY "public can read owner businesses" ON businesses FOR SELECT USING (true)';
    EXECUTE 'CREATE POLICY "owners can insert own businesses" ON businesses FOR INSERT WITH CHECK (owner_id = auth.uid())';
    EXECUTE 'CREATE POLICY "owners can update own businesses" ON businesses FOR UPDATE USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid())';
    EXECUTE 'CREATE POLICY "owners can delete own businesses" ON businesses FOR DELETE USING (owner_id = auth.uid())';
  END IF;
END $$;

-- payment_transactions.owner_id juga owner user.
DO $$
BEGIN
  IF to_regclass('public.payment_transactions') IS NOT NULL THEN
    ALTER TABLE payment_transactions DROP CONSTRAINT IF EXISTS payment_transactions_owner_id_fkey;
    ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS owner_id uuid;
    ALTER TABLE payment_transactions ALTER COLUMN owner_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'payment_transactions'
        AND column_name = 'owner_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE payment_transactions
        ALTER COLUMN owner_id TYPE uuid
        USING CASE
          WHEN owner_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN owner_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_transactions_owner_id_fkey') THEN
      UPDATE payment_transactions
      SET owner_id = NULL
      WHERE owner_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = payment_transactions.owner_id);

      ALTER TABLE payment_transactions
        ADD CONSTRAINT payment_transactions_owner_id_fkey
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

-- Kolom-kolom user_id di tabel realtime AfterMe juga harus uuid.
DO $$
BEGIN
  IF to_regclass('public.queues') IS NOT NULL THEN
    ALTER TABLE queues ADD COLUMN IF NOT EXISTS user_id uuid;
    ALTER TABLE queues ALTER COLUMN user_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'queues'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE queues
        ALTER COLUMN user_id TYPE uuid
        USING CASE
          WHEN user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN user_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'queues_user_id_fkey') THEN
      UPDATE queues
      SET user_id = NULL
      WHERE user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = queues.user_id);

      ALTER TABLE queues
        ADD CONSTRAINT queues_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;

  IF to_regclass('public.appointments') IS NOT NULL THEN
    ALTER TABLE appointments ADD COLUMN IF NOT EXISTS user_id uuid;
    ALTER TABLE appointments ALTER COLUMN user_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'appointments'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE appointments
        ALTER COLUMN user_id TYPE uuid
        USING CASE
          WHEN user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN user_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appointments_user_id_fkey') THEN
      UPDATE appointments
      SET user_id = NULL
      WHERE user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = appointments.user_id);

      ALTER TABLE appointments
        ADD CONSTRAINT appointments_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;

  IF to_regclass('public.messages') IS NOT NULL THEN
    ALTER TABLE messages ADD COLUMN IF NOT EXISTS user_id uuid;
    ALTER TABLE messages ALTER COLUMN user_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'messages'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE messages
        ALTER COLUMN user_id TYPE uuid
        USING CASE
          WHEN user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN user_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'messages_user_id_fkey') THEN
      UPDATE messages
      SET user_id = NULL
      WHERE user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = messages.user_id);

      ALTER TABLE messages
        ADD CONSTRAINT messages_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;

  IF to_regclass('public.user_preferences') IS NOT NULL THEN
    DELETE FROM user_preferences
    WHERE user_id IS NOT NULL
      AND user_id::text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'user_preferences'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE user_preferences
        ALTER COLUMN user_id TYPE uuid
        USING user_id::text::uuid;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_preferences_user_id_fkey') THEN
      DELETE FROM user_preferences
      WHERE NOT EXISTS (SELECT 1 FROM users WHERE users.id = user_preferences.user_id);

      ALTER TABLE user_preferences
        ADD CONSTRAINT user_preferences_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;

  IF to_regclass('public.user_favorites') IS NOT NULL THEN
    DELETE FROM user_favorites
    WHERE user_id IS NOT NULL
      AND user_id::text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'user_favorites'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE user_favorites
        ALTER COLUMN user_id TYPE uuid
        USING user_id::text::uuid;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_favorites_user_id_fkey') THEN
      DELETE FROM user_favorites
      WHERE NOT EXISTS (SELECT 1 FROM users WHERE users.id = user_favorites.user_id);

      ALTER TABLE user_favorites
        ADD CONSTRAINT user_favorites_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
END $$;

-- reviews.user_id berasal dari user login. Review satu user per service/menu.
DO $$
BEGIN
  IF to_regclass('public.reviews') IS NOT NULL THEN
    ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
    ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id uuid;
    ALTER TABLE reviews ALTER COLUMN user_id DROP NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'reviews'
        AND column_name = 'user_id'
        AND data_type <> 'uuid'
    ) THEN
      ALTER TABLE reviews
        ALTER COLUMN user_id TYPE uuid
        USING CASE
          WHEN user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
            THEN user_id::text::uuid
          ELSE NULL
        END;
    END IF;

    IF to_regclass('public.users') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_user_id_fkey') THEN
      UPDATE reviews
      SET user_id = NULL
      WHERE user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM users WHERE users.id = reviews.user_id);

      ALTER TABLE reviews
        ADD CONSTRAINT reviews_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;

    CREATE UNIQUE INDEX IF NOT EXISTS reviews_service_user_unique_idx
      ON reviews(service_id, user_id)
      WHERE user_id IS NOT NULL;
  END IF;
END $$;

-- Pasang ulang policy dasar yang bergantung pada auth.uid().
DO $$
BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    ALTER TABLE users ENABLE ROW LEVEL SECURITY;
    EXECUTE 'DROP POLICY IF EXISTS "users can insert own profile" ON users';
    EXECUTE 'DROP POLICY IF EXISTS "users can read own profile" ON users';
    EXECUTE 'DROP POLICY IF EXISTS "users can update own profile" ON users';
    EXECUTE 'CREATE POLICY "users can insert own profile" ON users FOR INSERT WITH CHECK (id = auth.uid())';
    EXECUTE 'CREATE POLICY "users can read own profile" ON users FOR SELECT USING (id = auth.uid())';
    EXECUTE 'CREATE POLICY "users can update own profile" ON users FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid())';
  END IF;

  IF to_regclass('public.user_preferences') IS NOT NULL THEN
    ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
    EXECUTE 'DROP POLICY IF EXISTS "users can manage own preferences" ON user_preferences';
    EXECUTE 'CREATE POLICY "users can manage own preferences" ON user_preferences FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
  END IF;

  IF to_regclass('public.user_favorites') IS NOT NULL THEN
    ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;
    EXECUTE 'DROP POLICY IF EXISTS "users can manage own favorites" ON user_favorites';
    EXECUTE 'CREATE POLICY "users can manage own favorites" ON user_favorites FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
  END IF;
END $$;
