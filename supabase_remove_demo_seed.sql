-- ============================================================
-- AfterMe - Remove Demo Seed Data Safely
-- Jalankan hanya di database AfterMe kalau sebelumnya sempat
-- menjalankan schema lama yang memasukkan demo data.
-- ============================================================

DO $$
BEGIN
  -- Hapus review demo berdasarkan id statis lama.
  IF to_regclass('public.reviews') IS NOT NULL THEN
    DELETE FROM reviews
    WHERE id IN (
      'r_bb_1','r1','r2','r3','r4','r5','r6','r7','r8','r9'
    );
  END IF;

  -- Kompatibilitas kalau pernah membuat tabel singular "review".
  IF to_regclass('public.review') IS NOT NULL THEN
    DELETE FROM review
    WHERE id IN (
      'r_bb_1','r1','r2','r3','r4','r5','r6','r7','r8','r9'
    );
  END IF;

  -- Hapus service/menu demo.
  IF to_regclass('public.services') IS NOT NULL THEN
    DELETE FROM services
    WHERE business_id IN ('b_barber','b1','b2','b3','b4','b5','b6','b7')
       OR id IN (
        's_bb_1','s_bb_2','s_bb_3',
        's1','s2','s3','s1_4','s1_5',
        's4','s5','s6','s2_4','s2_5',
        's7','s8','s3_3','s3_4','s3_5',
        's9','s4_2','s4_3','s4_4','s4_5',
        's10','s5_2','s5_3','s5_4','s5_5',
        's11','s6_2','s6_3','s6_4','s6_5',
        's7_1','s7_2','s7_3','s7_4','s7_5'
       );
  END IF;

  -- Hapus business demo. Data UMKM asli yang dibuat dari app punya id berbeda.
  IF to_regclass('public.businesses') IS NOT NULL THEN
    DELETE FROM businesses
    WHERE id IN ('b_barber','b1','b2','b3','b4','b5','b6','b7');
  END IF;

  -- Hapus user dummy seed lama jika sempat masuk.
  IF to_regclass('public.users') IS NOT NULL THEN
    DELETE FROM users
    WHERE id::text IN (
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      '33333333-3333-4333-8333-333333333333',
      '44444444-4444-4444-8444-444444444444',
      '55555555-5555-4555-8555-555555555555'
    );
  END IF;
END $$;
