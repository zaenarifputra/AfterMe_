-- ============================================================
-- AfterMe - Fix Row Level Security
-- Jalankan di Supabase Dashboard > SQL Editor
-- ============================================================

-- Disable RLS untuk semua tabel (cocok untuk demo/MVP)
alter table users disable row level security;
alter table businesses disable row level security;
alter table services disable row level security;
alter table reviews disable row level security;
alter table queues disable row level security;
alter table appointments disable row level security;
alter table messages disable row level security;
alter table user_preferences disable row level security;
alter table user_favorites disable row level security;
