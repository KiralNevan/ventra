# 10 — Security Checklist

**Status:** v1.0

## 1. Tenant Isolation

- [ ] Semua model tenant memakai `BelongsToOrganization`.
- [ ] Route model binding di-resolve setelah organisasi aktif.
- [ ] Policy mengecek membership, bukan hanya login.
- [ ] Test lintas organisasi untuk setiap fitur baru.
- [ ] Magic link tidak bisa mengakses data organisasi lain.

## 2. Magic Link

- [ ] Token 128-bit, disimpan sebagai hash.
- [ ] Expiry jelas; bisa dirotasi.
- [ ] Token portal dan rundown terpisah.
- [ ] PIN di-hash Argon2/bcrypt.
- [ ] Rate limit PIN dan endpoint publik.
- [ ] `Cache-Control: no-store` pada respons portal.

## 3. Pembayaran

- [ ] Signature webhook diverifikasi.
- [ ] Webhook idempotent (`gateway + event_id`).
- [ ] Nominal dicek terhadap transaksi.
- [ ] `PAID` hanya dari webhook/admin.
- [ ] Secret key tidak masuk repo.
- [ ] Rekonsiliasi transaksi pending.

## 4. File

- [ ] File disimpan privat.
- [ ] Akses lewat signed URL berumur pendek.
- [ ] Validasi MIME dan ukuran.
- [ ] File tidak bisa diakses lintas organisasi.
- [ ] Hapus file dari storage saat record dihapus.

## 5. Aplikasi

- [ ] CSRF aktif untuk route web.
- [ ] Rate limit login dan endpoint publik.
- [ ] Validasi input di FormRequest.
- [ ] Tidak ada data sensitif di log.
- [ ] Dependency audit (`composer audit`, `npm audit`).
- [ ] Sentry tidak mengirim PII.

## 6. Operasional

- [ ] Backup harian + uji restore.
- [ ] Secret di environment/secret manager.
- [ ] Akses production dibatasi.
- [ ] Prosedur insiden dan rotasi kredensial.
- [ ] Log akses admin.

## 7. Audit Backend 5 Desember 2026

Temuan yang sudah diperbaiki:

- [x] **Show Director bisa melihat data finansial** di halaman proyek, daftar proyek, dan dashboard. Sekarang `canManage` menyembunyikan kontrak, termin, CR, fee kru, expense, profit, dan dokumen.
- [x] **Admin bisa mengundang owner** (privilege escalation). Sekarang hanya owner yang bisa mengundang owner.
- [x] **Global scope tenant terbuka** saat organisasi belum di-resolve. Sekarang *fail closed* (`1 = 0`) dan relasi publik memakai scope eksplisit.
- [x] **PIN portal hanya dibatasi per IP**. Sekarang ada limiter per token (5 percobaan / 15 menit).
- [x] **Token check-in kru tidak kedaluwarsa**. Sekarang berlaku sampai H+1 acara.
- [x] **Catatan internal rundown ikut terkirim ke vendor**. Sekarang `notes` tidak dikirim ke halaman publik.
- [x] **Tidak ada security headers**. Sekarang `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS (HTTPS), dan `Cache-Control: no-store` untuk halaman token.
- [x] **Dependency backend**. `composer audit` bersih.
- [ ] **Dependency frontend/build**. `npm audit` masih menyisakan 8 advisory di dev/build dependencies (`typescript-eslint`, `brace-expansion`, `minimatch`); tidak dipakai saat runtime backend.
- [x] **Email verification belum diwajibkan.** `MustVerifyEmail` dan middleware `verified` sudah aktif di route aplikasi dan settings.
- [x] **Audit log aksi sensitif** sudah terpusat di `audit_logs`, dengan viewer `/settings/audit` dan export CSV.
- [x] **2FA owner/admin** tersedia sebagai TOTP + recovery codes di `/settings/two-factor`.
- [x] **Rate limit register/forgot/reset** ditambahkan (5/menit).
- [ ] **Uji penetrasi eksternal** dan review legal sebelum produksi.

## 8. Post-Pilot Hardening (5 Desember 2026)

- [x] Email verification enforced untuk route aplikasi dan settings.
- [x] Audit log terpusat untuk non-GET request dan event auth; metadata tidak menyimpan payload sensitif.
- [x] 2FA TOTP + recovery codes, challenge login untuk password dan Google.
- [x] Billing/quota dengan aktivasi Pro/PPE dan invoice PDF.
- [x] WA outbox idempotency key, retry 3x, scheduler H-7/H-1/H-3.
- [x] QR rundown memakai slug stabil (bukan token rahasia) dan open tracking dengan hash IP.
- [x] QR rundown berlaku sampai H+7 acara; slug kedaluwarsa ditolak dan dirotasi saat dibuka kembali.
- [x] Magic link dipindah ke tabel `magic_links`; link lama tetap valid sampai expiry, sedangkan rotasi mencabut semua link lama.
- [x] Realtime token HMAC short-lived, CORS origin terbatas, Rust gateway + polling fallback.
- [x] PWA manifest/service worker + IndexedDB snapshot.
- [x] Export CSV dengan proteksi formula injection dan command retensi `data:prune`.
- [x] Backup/restore SQLite lokal diuji (`integrity_check=ok`).
- [ ] WAF/edge rate limit, Sentry, Better Stack, staging HTTPS, dan secure cookie production.
- [ ] External pentest, KYC Midtrans, badan hukum, dan domain final.
- [ ] Load test staging dengan PostgreSQL/Redis dan 100+ koneksi SSE per acara.


