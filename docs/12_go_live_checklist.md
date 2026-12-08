# 12 — Go-Live Checklist (Staging & Production)

**Status:** v1.0 — disiapkan 8 Desember 2026
**Target:** staging PostgreSQL/Redis, lalu production pilot Ravlo.

Dokumen ini adalah urutan operasional. Jangan melompat ke production sebelum
staging lulus smoke test.

---

## 1. Prasyarat akun & aset

- [ ] Project Railway (web + worker + scheduler + Redis + PostgreSQL).
- [ ] Domain final + akses DNS.
- [ ] Midtrans production: KYC selesai, `server_key` dan `client_key` aktif.
- [ ] Fonnte atau Wablas: token aktif dan nomor pengirim siap.
- [ ] Google OAuth client (production callback URL).
- [ ] Resend (atau provider email lain) untuk email verifikasi/reset.
- [ ] Better Stack / uptime monitor.
- [ ] Sentry: **belum terpasang di repo** — install `sentry/sentry-laravel`
      sebelum production, atau pakai log Railway + Better Stack untuk pilot.
- [ ] Railway volume untuk `storage/app` **atau** S3 bucket. Tanpa ini,
      file kontrak/bukti transfer hilang setiap redeploy.
- [ ] Backup PostgreSQL: aktifkan backup harian Railway, atau jadwalkan
      `pg_dump` ke object storage.

---

## 2. Environment variables

Gunakan daftar ini sebagai sumber kebenaran. Jangan menaruh secret di repo.

### Aplikasi

```env
APP_NAME=Ravlo
APP_ENV=production
APP_KEY=base64:...
APP_DEBUG=false
APP_URL=https://ravlo.id
APP_TIMEZONE=Asia/Jakarta
APP_LOCALE=id
APP_FALLBACK_LOCALE=en
LOG_CHANNEL=stack
LOG_LEVEL=warning
```

> `AppServiceProvider` menolak boot jika `APP_DEBUG=true` atau
> `SESSION_SECURE_COOKIE` bukan `true` di `APP_ENV=production`.

### Database & Redis

```env
DB_CONNECTION=pgsql
DB_HOST=...
DB_PORT=5432
DB_DATABASE=ravlo
DB_USERNAME=...
DB_PASSWORD=...
DB_SSLMODE=require

REDIS_CLIENT=predis
REDIS_HOST=...
REDIS_PORT=6379
REDIS_PASSWORD=...

SESSION_DRIVER=redis
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
CACHE_STORE=redis
QUEUE_CONNECTION=redis
```

> Image Docker tidak memasang ekstensi `phpredis`. Gunakan `predis`
> (sudah ada di `composer.json`).

### Pembayaran

```env
PAYMENT_GATEWAY=midtrans
MIDTRANS_SERVER_KEY=...
MIDTRANS_CLIENT_KEY=...
MIDTRANS_IS_PRODUCTION=true
MIDTRANS_FINISH_URL=https://ravlo.id/payments/finish
MIDTRANS_ENABLED_PAYMENTS=

MANUAL_PAYMENT_INSTRUCTIONS="Transfer ke rekening EO, lalu unggah bukti transfer di portal."
BILLING_MANUAL_INSTRUCTIONS="Transfer ke rekening Ravlo, lalu konfirmasi pembayaran ke admin Ravlo."
```

### WhatsApp & realtime

```env
WHATSAPP_DRIVER=fonnte
FONNTE_TOKEN=...
WHATSAPP_REMINDERS_ENABLED=true

REALTIME_DRIVER=rust
REALTIME_RUST_ENABLED=true
REALTIME_RUST_URL=https://realtime.ravlo.id
REALTIME_SECRET=<random 32+ byte, sama dengan gateway>
REALTIME_CORS_ORIGIN=https://ravlo.id
REDIS_URL=redis://...
```

> `REALTIME_SECRET` kosong akan melempar exception saat token dibuat.
> Jangan memakai nilai default.

### Email & Google

```env
MAIL_MAILER=resend
RESEND_API_KEY=...
MAIL_FROM_ADDRESS="no-reply@ravlo.id"
MAIL_FROM_NAME="Ravlo"

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://ravlo.id/auth/google/callback
```

---

## 3. Build & deploy

### Web

```bash
docker build -t ravlo-web .
docker run --rm -e APP_KEY=... ravlo-web php artisan migrate --force
```

Di Railway, set start command web ke default image (`supervisord` sudah
menjalankan nginx + php-fpm di port `8080`). Tambahkan healthcheck:
`GET /up`.

### Queue worker

Service terpisah dari image yang sama:

```bash
php artisan queue:work --sleep=3 --tries=3 --max-time=3600
```

### Scheduler

Service terpisah dari image yang sama:

```bash
php artisan schedule:work
```

Atau cron: `* * * * * php artisan schedule:run`.

### Realtime gateway

Gunakan `rust-gateway/Dockerfile`:

```bash
docker build -t ravlo-realtime ./rust-gateway
```

Env yang wajib: `REALTIME_SECRET` (sama dengan Laravel), `REALTIME_BIND=0.0.0.0:8081`,
`REALTIME_CORS_ORIGIN`, `REDIS_URL`. Healthcheck: `GET /health`.

### Setelah deploy

```bash
php artisan migrate --force
php artisan optimize:clear   # jika APP_OPTIMIZE tidak dipakai
```

---

## 4. Smoke test staging

- [ ] `GET /up` → 200.
- [ ] Register akun baru → verifikasi email masuk.
- [ ] Login owner/admin, aktifkan 2FA, logout/login dengan TOTP.
- [ ] Buat proyek + portal PIN + link rundown.
- [ ] Upload kontrak (pastikan file bertahan setelah redeploy/volume).
- [ ] Import CSV rundown; geser sesi; broadcast; buka `/r/{token}` di HP.
- [ ] Buat termin; unggah bukti transfer; verifikasi admin.
- [ ] Checkout invoice manual; cek PDF.
- [ ] Uji webhook Midtrans sandbox:
      `curl -X POST https://.../api/webhooks/midtrans` dengan signature valid.
- [ ] Kirim WhatsApp dari outbox; cek status SENT di provider.
- [ ] Buka Rundown dengan `REALTIME_DRIVER=rust`; cek `/health` gateway.
- [ ] Matikan gateway → halaman harus fallback ke polling.
- [ ] Jalankan `data:prune` dan `whatsapp:reminders` manual di staging.
- [ ] Cek audit log, analytics, export CSV.
- [ ] Cek header keamanan dan cookie `Secure` + `HttpOnly`.

---

## 5. Production checklist

- [ ] `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`.
- [ ] Domain HTTPS aktif, redirect HTTP → HTTPS.
- [ ] Midtrans production KYC selesai; webhook URL production terdaftar.
- [ ] Nomor WhatsApp production terhubung dan template disetujui.
- [ ] Backup harian + uji restore ke staging.
- [ ] Uptime monitor + alert WhatsApp on-call.
- [ ] Sentry/error tracking aktif (atau log aggregation).
- [ ] Rate limit edge/WAF jika tersedia.
- [ ] Legal: PT/CV, ToS, Privacy, refund, DPA, design partner agreement.
- [ ] Pentest eksternal atau minimal review keamanan independen.
- [ ] CI hijau di `.github/workflows` (butuh token dengan scope `workflow`).

---

## 6. Rollback

1. Deploy ulang commit sebelumnya (Railway: redeploy previous build).
2. Jangan rollback migrasi database secara otomatis; pulihkan dari backup
   jika migrasi bermasalah.
3. Cek `/up`, login, portal, dan webhook setelah rollback.
4. Catat insiden di `todo.md` progress log dan audit manual.

---

## 7. Batasan yang masih diterima untuk pilot

- QR rundown tidak kedaluwarsa.
- Reminder WhatsApp dapat merotasi link portal lama.
- SSE Laravel menahan worker; gunakan gateway Rust untuk acara ramai.
- White-label Pro baru berupa flag, belum diterapkan di UI.
- Belum ada replay `Last-Event-ID`; fallback polling adalah jalur pemulihan.
