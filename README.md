# Ventra — Event & Crew Operating System

Ventra adalah web app/PWA untuk EO/WO dan vendor acara: mengunci brief,
mengelola termin, dan menjaga rundown tetap sinkron di Hari-H.

## Status

- **Fase:** MVP core implemented — pilot preparation
- **Backlog:** [`todo.md`](./todo.md)
- **Keputusan produk:** [`docs/00_keputusan_produk.md`](./docs/00_keputusan_produk.md)
- **Desain teknis:** [`docs/07_technical_design.md`](./docs/07_technical_design.md)
- **Pembayaran:** [`docs/payments-module.md`](./docs/payments-module.md)

## Fitur Saat Ini

- Organisasi, membership, role owner/admin/show director
- Proyek + client portal magic link + PIN
- Brief + lock + change request dual approval
- Termin, bukti transfer, verifikasi manual, webhook Midtrans
- Upload kontrak/moodboard + signed URL
- Import CSV rundown + copy acara sebelumnya
- Live rundown: shift +5/+15/+30, fixed anchor, broadcast, polling vendor
- Kru, deteksi bentrok, check-in magic link
- Profit proyek, kas masuk, expense
- Google login + undangan anggota
- Dashboard **Control Room**: arus pembayaran, status portofolio, kesiapan rundown, timeline runway acara

## Stack

| Layer | Pilihan |
|---|---|
| Backend | Laravel 12 (PHP 8.2) |
| Frontend | React 19 + Inertia + TypeScript + Tailwind + shadcn/ui |
| Database | SQLite untuk lokal; PostgreSQL untuk staging/production |
| Queue/Cache | Database untuk lokal; Redis untuk staging/production |
| Realtime | SSE; Rust gateway (target), Laravel Reverb (fallback) |
| Payment | Midtrans Snap + transfer manual |

## Struktur

```
app/
├── Payments/              modul pembayaran
├── Http/
├── Models/
└── ...
docs/                      keputusan, arsitektur, desain teknis
resources/js/              React/Inertia
routes/
├── web.php
├── api.php
└── payments.php           webhook Midtrans
tests/
└── Feature/PaymentFlowTest.php
todo.md                    backlog eksekusi
```

## Setup Lokal

Prasyarat: PHP 8.2+, Composer, Node.js 20+, npm.

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm run build
php artisan serve
```

Buka `http://localhost:8000`.

### Data Demo

`php artisan migrate --seed` membuat:

- Login: `test@example.com` / `password`
- Organisasi: **Ventra Demo EO**
- 11 proyek demo: 6 aktif, 3 selesai, 1 draft, 1 dibatalkan
- Proyek utama: **Pernikahan Demo Andi & Sari** dengan 2 termin, brief, 4 sesi rundown, 3 kru, 3 expense, 1 change request, dan 1 broadcast
- Proyek lain tersebar dalam 6 minggu ke depan dan 5 bulan ke belakang supaya grafik pembayaran, timeline, dan kesiapan rundown langsung terisi
- Link client portal & live rundown dicetak di console

Kalau database sudah ada dan tidak ingin menghapus data:

```bash
php artisan db:seed --class=DemoSeeder
```

### Database

Default lokal memakai SQLite. Untuk staging/production, aktifkan PostgreSQL
di `.env`:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=ventra
DB_USERNAME=ventra
DB_PASSWORD=
```

### Redis

Untuk lokal, queue/cache/session memakai database. Untuk staging/production:

```env
REDIS_CLIENT=predis
QUEUE_CONNECTION=redis
CACHE_STORE=redis
SESSION_DRIVER=redis
```

Tambahkan `predis/predis` jika runtime tidak punya ekstensi `phpredis`.

## Test

```bash
php artisan test
php artisan test --filter=PaymentFlowTest
```

## Payment

Modul pembayaran sudah terpasang di `app/Payments`. Endpoint webhook:

```
POST /api/webhooks/midtrans
```

Konfigurasi ada di `config/payments.php` dan `.env.example`. Untuk lokal,
`PAYMENT_GATEWAY=manual` dipakai agar tidak memanggil Midtrans.

## Branch & PR

- Jangan commit langsung ke `main`.
- Buat branch `feat/...`, `fix/...`, atau `chore/...`.
- Buka PR dan tunggu CI hijau sebelum merge.

## Dokumen

| Dokumen | Isi |
|---|---|
| `todo.md` | Backlog eksekusi |
| `docs/00_keputusan_produk.md` | Keputusan produk |
| `docs/03_arsitektur_database_api.md` | Database & API |
| `docs/05_roadmap_sprint_qa.md` | Historical |
| `docs/06_payment_architecture.md` | Arsitektur pembayaran |
| `docs/07_technical_design.md` | Desain teknis |
| `docs/payments-module.md` | Panduan modul pembayaran |
| `docs/prd_teknis_ventra.md` | PRD |
