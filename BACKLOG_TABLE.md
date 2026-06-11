# AfterMe - Product Backlog Table

**Format untuk Excel/Spreadsheet**

---

## ✅ COMPLETED TASKS

| Task ID | Task Name | User Story | Hypothesis | Priority | PIC | Status | Metric Success |
|---------|-----------|------------|------------|----------|-----|--------|----------------|
| T-1 | Setup Arsitektur & Tech Stack | Sebagai developer, saya ingin fondasi project (React+TypeScript+Supabase+Express) siap pakai agar pengembangan fitur bisa langsung dimulai. | Tech stack modern (React 19+Express+Supabase) mampu menghasilkan real-time SPA tanpa perlu REST API terpisah yang kompleks. | High | Dev | Done | Project berjalan, DB terhubung, TypeScript compiled |
| T-2 | Autentikasi & Session Management | Sebagai user, saya ingin login aman dengan email/password dan session tersimpan agar tidak perlu login ulang setiap refresh. | Sistem autentikasi sederhana dengan localStorage mampu menyimpan session user dengan aman untuk MVP. | High | Dev | Done | Login berhasil, session tersimpan, auto-login works |
| T-3 | Dashboard Home & Business Listing | Sebagai user, saya ingin melihat daftar bisnis terdekat dengan informasi queue real-time agar bisa memilih tempat dengan antrian paling sedikit. | Visual card dengan status "Open/Closed" dan jumlah waiting meningkatkan keputusan user dalam memilih bisnis. | High | Kreatif | Done | List businesses, filter, search berfungsi |
| T-4 | Business Detail & Service Selection | Sebagai user, saya ingin melihat detail bisnis (foto, lokasi, services) dan memilih layanan yang saya butuhkan sebelum join queue. | Halaman detail yang informatif dengan foto, map, dan deskripsi service meningkatkan kepercayaan user. | High | Kreatif | Done | 10+ sections, photo gallery, maps, service selection |
| T-5 | Queue Management (Join, Cancel, Status) | Sebagai user, saya ingin join antrian virtual, melihat nomor urut saya, dan cancel jika berubah pikiran. | Virtual queue mengurangi waktu tunggu fisik dan user bisa melakukan aktivitas lain sambil menunggu. | High | Dev | Done | Join queue, cancel, real-time status, progress bar |
| T-6 | Appointment Booking System | Sebagai user, saya ingin book appointment di tanggal dan waktu tertentu agar tidak perlu antri di tempat. | Appointment booking mengurangi waktu tunggu user dan memudahkan bisnis mengelola kapasitas harian. | High | Dev | Done | Calendar picker, time slots, book appointment |
| T-7 | Real-time Queue Updates (SSE) | Sebagai user, saya ingin melihat update antrian secara real-time tanpa refresh manual. | Server-Sent Events (SSE) mampu memberikan real-time updates yang efisien untuk ratusan concurrent users. | High | Dev | Done | SSE connection, auto-refresh, multi-device sync |
| T-8 | History & Transaction Records | Sebagai user, saya ingin melihat riwayat antrian dan appointment yang sudah completed/cancelled untuk tracking purposes. | History page meningkatkan transparency dan memudahkan user tracking layanan yang pernah digunakan. | Medium | Dev | Done | History page, real-time updates, filter by status |
| T-9 | Messages & Notifications System | Sebagai user, saya ingin menerima notifikasi ketika giliran saya hampir tiba atau ada update dari bisnis. | In-app messaging mengurangi missed turns dan meningkatkan communication antara bisnis dan customer. | Medium | Dev | Done | Messages page, auto-notification, chat, read/unread |
| T-10 | Multi-Language Support (EN/ID) | Sebagai user Indonesia, saya ingin menggunakan aplikasi dalam Bahasa Indonesia agar lebih mudah dipahami. | Multi-language support meningkatkan adopsi user lokal dan global expansion readiness. | Medium | Dev | Done | 11 pages, 163+ keys, language switcher, no hardcoded strings |
| T-11 | Owner Dashboard (Queue Management) | Sebagai owner bisnis, saya ingin mengelola antrian customer dari dashboard (call next, complete, cancel). | Owner dashboard menggantikan sistem antrian manual dan meningkatkan efisiensi operasional. | High | Business | Done | 4 tabs, call next, complete, reorder, queue history |
| T-12 | Owner Dashboard (Appointment Management) | Sebagai owner, saya ingin melihat dan mengelola appointments customer (upcoming, completed, cancelled). | Centralized appointment management meningkatkan visibility dan reduces no-shows. | High | Business | Done | 3 tabs, mark completed, cancel, chat with customer |
| T-13 | Notification Settings (Owner) | Sebagai owner, saya ingin mengatur reminder otomatis untuk customer sebelum appointment (15/30/60/120 menit). | Automated reminders mengurangi no-shows hingga 50% dan meningkatkan customer satisfaction. | Medium | Business | Done | Enable/disable, set minutes, custom template, auto-send |
| T-14 | Favorites System | Sebagai user, saya ingin menyimpan bisnis favorit agar mudah diakses kembali. | Favorites feature meningkatkan repeat visits dan customer loyalty. | Low | Dev | Done | Add/remove favorites, favorites page, localStorage |
| T-15 | Search & Filter System | Sebagai user, saya ingin mencari bisnis berdasarkan nama atau kategori dengan cepat. | Efficient search meningkatkan user experience dan reduces time to find business. | Medium | Dev | Done | Search by name/category, real-time results, 8 categories |
| T-16 | Profile & Settings | Sebagai user, saya ingin mengelola profil saya dan mengatur preferensi aplikasi. | Profile customization meningkatkan engagement dan user satisfaction. | Low | Kreatif | Done | Profile page, language switcher, settings, FAQ, logout |

---

## 🚧 IN PROGRESS / PLANNED TASKS

| Task ID | Task Name | User Story | Hypothesis | Priority | PIC | Status | Metric Success |
|---------|-----------|------------|------------|----------|-----|--------|----------------|
| T-17 | Database Schema & RLS Setup | Sebagai platform, saya ingin database dengan Row Level Security agar data user terisolasi dengan aman. | Supabase RLS policies mampu mengamankan data multi-user tanpa logic di aplikasi. | High | Dev | In Progress | RLS enabled, policies tested, data isolated |
| T-18 | Service Reviews & Ratings | Sebagai user, saya ingin memberikan review dan rating untuk service yang sudah saya gunakan. | User reviews meningkatkan trust dan membantu user lain memilih service terbaik. | Medium | Business | Planned | Review form, star rating, display reviews, avg rating |
| T-19 | Push Notifications (PWA) | Sebagai user, saya ingin menerima push notification ketika giliran saya hampir tiba meskipun app tertutup. | Push notifications mengurangi missed queues dan meningkatkan user retention. | High | Dev | Planned | PWA manifest, service worker, push permission, notification works |
| T-20 | Analytics Dashboard (Owner) | Sebagai owner, saya ingin melihat analytics (total customer, peak hours, popular services) untuk optimize operations. | Data-driven insights meningkatkan decision making dan revenue hingga 30%. | Medium | Business | Planned | Analytics page, metrics charts, date filter, export report |
| T-21 | Payment Integration (Deposit/Prepayment) | Sebagai owner, saya ingin mengaktifkan prepayment untuk mengurangi no-shows. | Prepayment system mengurangi no-shows hingga 70% dan meningkatkan commitment. | Low | Business | Planned | Payment gateway, deposit option, payment tracking, refund |
| T-22 | Multi-Branch Support | Sebagai owner dengan multiple locations, saya ingin mengelola semua cabang dari 1 akun. | Multi-branch management meningkatkan scalability untuk business dengan beberapa outlet. | Medium | Dev | Planned | Multiple branches, branch selection, separate queues, unified analytics |
| T-23 | Loyalty Program | Sebagai frequent user, saya ingin mendapatkan reward points untuk setiap visit. | Loyalty program meningkatkan repeat visits hingga 40% dan customer lifetime value. | Low | Business | Planned | Points system, earn/redeem points, loyalty tiers, expiry |
| T-24 | QR Code Check-in | Sebagai user, saya ingin scan QR code di lokasi untuk auto check-in tanpa input manual. | QR code check-in mengurangi friction dan meningkatkan onsite experience. | Medium | Dev | Planned | QR generator, QR scanner, auto check-in, validation |
| T-25 | Waiting Time Prediction (ML) | Sebagai user, saya ingin tahu estimasi waktu tunggu yang akurat berdasarkan historical data. | ML-based prediction meningkatkan accuracy estimasi waktu hingga 85% dibanding average calculation. | Low | Data Science | Planned | Historical data, ML model, prediction API, accuracy >80% |
| T-26 | Mobile App (React Native) | Sebagai user, saya ingin native mobile app untuk experience yang lebih smooth dan push notifications. | Native app meningkatkan engagement 3x dibanding web app dan retention 2x lebih tinggi. | High | Dev | Planned | iOS/Android app, shared codebase, native push, app store published |
| T-27 | Business Registration & Onboarding | Sebagai business owner baru, saya ingin self-register dan setup business profile sendiri tanpa admin. | Self-service onboarding meningkatkan acquisition rate hingga 10x dan reduces manual work. | High | Business | Planned | Registration form, email verification, profile setup wizard, approval |
| T-28 | Deployment & DevOps | Sebagai platform, saya ingin aplikasi deployed ke production dengan CI/CD pipeline. | Automated deployment mengurangi downtime dan meningkatkan release frequency. | High | DevOps | Planned | Production deployment, CI/CD, SSL, monitoring, backup |
| T-29 | Admin Panel (Super Admin) | Sebagai platform admin, saya ingin dashboard untuk manage users, businesses, dan monitor system health. | Admin panel meningkatkan operational efficiency dan reduces support ticket time. | Medium | Dev | Planned | Admin dashboard, user/business CRUD, metrics, audit logs |
| T-30 | Testing & Quality Assurance | Sebagai developer, saya ingin automated testing untuk memastikan kualitas code dan mengurangi bugs. | Test coverage > 80% mengurangi production bugs hingga 60%. | High | QA | Planned | Unit tests, integration tests, E2E tests, coverage >80% |

---

## 📊 Summary Statistics

| Category | Count |
|----------|-------|
| **Total Tasks** | 30 |
| **Completed** | 16 (53%) |
| **In Progress** | 1 (3%) |
| **Planned** | 13 (43%) |

| Priority | Count |
|----------|-------|
| **High** | 12 tasks |
| **Medium** | 11 tasks |
| **Low** | 7 tasks |

| PIC | Count |
|-----|-------|
| **Dev Team** | 14 tasks |
| **Business Team** | 9 tasks |
| **Kreatif Team** | 3 tasks |
| **QA Team** | 1 task |
| **DevOps Team** | 1 task |
| **Data Science Team** | 1 task |

---

**Format**: Copy tabel di atas dan paste ke Excel/Google Sheets  
**Last Updated**: 2026-05-20

