# AfterMe Azure SaaS Roadmap

## Fase 1 - Frontend/Backend Alignment

- Marketplace user tetap publik melalui `GET /api/businesses`.
- Aksi user seperti antre, booking, favorit, review, chat, dan preferensi wajib memakai Supabase access token.
- Aksi owner seperti panggil antrean, ubah profil bisnis, kelola layanan, appointment, AI Studio, dan settings wajib lolos ownership check di backend.
- Paket Starter/Growth/Pro mulai dipakai di frontend dan backend. Backend tetap menjadi sumber validasi limit fitur.

## Fase 2 - Azure Deployment Baseline

- Frontend: Azure Static Web Apps atau Azure App Service.
- Backend Express/Vite: Azure App Service atau Azure Container Apps.
- Secrets: Azure Key Vault, bukan file `.env` di repo.
- Required backend environment variables:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `GEMINI_API_KEY` jika AI Studio aktif
  - `PAYMENT_WEBHOOK_SECRET` setelah payment gateway masuk
- Required frontend environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

## Fase 3 - Multitenant Model

Tambahkan tabel inti:

- `tenants`: organisasi UMKM.
- `tenant_members`: owner, admin, staff, cashier.
- `businesses`: outlet/toko yang dimiliki tenant.
- `subscriptions`: status paket tenant.
- `plan_entitlements`: limit fitur per paket.

Aturan:

- User biasa bisa melihat toko aktif dan mengambil antrean.
- Owner/staff hanya bisa mengelola bisnis di tenant mereka.
- Semua endpoint mutasi harus derive user dari token, bukan dari request body.

## Fase 4 - Payment Gateway

Alur:

1. Owner memilih paket.
2. Backend membuat invoice/payment session.
3. Payment gateway mengirim webhook.
4. Backend memverifikasi signature webhook.
5. Backend mengaktifkan atau memperbarui `subscriptions`.
6. Entitlement fitur dibaca dari subscription aktif.

Rekomendasi Indonesia:

- Midtrans untuk checkout/invoice sederhana.
- Xendit jika ingin subscription/recurring lebih awal.

## Fase 5 - Production Hardening

- Aktifkan Supabase RLS.
- Gunakan `SUPABASE_SERVICE_ROLE_KEY` hanya di backend Azure.
- Tambahkan idempotency key untuk payment webhook.
- Tambahkan audit log untuk aksi owner.
- Tambahkan unique constraint nomor antrean per bisnis/per hari.
- Pisahkan bundle dashboard owner dengan dynamic import.
