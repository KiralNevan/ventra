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
