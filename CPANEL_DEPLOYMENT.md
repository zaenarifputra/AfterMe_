# Deploy AfterMe di cPanel

AfterMe bukan website HTML statis biasa. Folder `dist` hanya frontend. Backend Express tetap harus jalan supaya login Supabase, owner dashboard, antrean, chat, webhook Midtrans, dan multi-tenant slug/subdomain bekerja.

## Build lokal

```powershell
npm.cmd install
npm.cmd run build
```

Output penting:

- `dist/` untuk frontend
- `app.js` untuk backend Express production
- `package.json` untuk dependency Node.js

## Struktur upload di cPanel Node.js App

Upload ke folder aplikasi Node.js, misalnya:

```txt
afterme-app/
  app.js
  package.json
  package-lock.json
  dist/
    index.html
    assets/
```

Jangan hanya upload `dist` ke `public_html` jika ingin backend bekerja.

## Setup Node.js App di cPanel

1. Buka **Setup Node.js App**.
2. Buat aplikasi baru.
3. Application root: folder tempat `app.js` berada, misalnya `afterme-app`.
4. Application startup file: `app.js`.
5. Node.js version: 20 atau versi terbaru yang tersedia.
6. Jalankan `npm install` dari menu Node.js App / terminal cPanel.
7. Restart aplikasi.

## Environment Variables

Tambahkan variable ini di Node.js App:

```env
NODE_ENV=production
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_APP_DOMAIN=afterme.my.id
APP_URL=https://afterme.my.id
MIDTRANS_MERCHANT_ID=...
MIDTRANS_SERVER_KEY=...
MIDTRANS_CLIENT_KEY=...
MIDTRANS_IS_PRODUCTION=false
```

Gunakan `MIDTRANS_IS_PRODUCTION=false` untuk sandbox dan `true` saat key production Midtrans sudah aktif.

## Midtrans

Di dashboard Midtrans, set webhook/notification URL ke:

```txt
https://app.afterme.my.id/webhooks/midtrans
```

Alias yang juga diterima backend:

```txt
https://afterme.my.id/api/subscriptions/webhook
https://afterme.my.id/api/webhooks/midtrans
```

Checkout owner dibuat dari dashboard **Paket & Billing**. Frontend hanya menerima `clientKey` dan token Snap, sedangkan `serverKey` tetap berada di environment backend.

## Domain dan subdomain

Untuk multi-tenant:

```txt
afterme.my.id
*.afterme.my.id
```

Keduanya harus diarahkan ke aplikasi Node.js yang sama. Aplikasi akan membaca subdomain, misalnya `barber.afterme.my.id`, lalu membuka toko dengan slug `barber`.

## Catatan

Kalau hosting cPanel tidak menyediakan Node.js App atau tidak mengizinkan wildcard subdomain, gunakan Azure App Service untuk backend production. cPanel boleh tetap dipakai untuk DNS/domain saja.
