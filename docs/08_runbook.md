# 08 — Runbook Operasional Ventra

**Status:** v1.0 (pilot)
**Support hours:** Jumat 17.00 – Minggu 23.00 WIB
**On-call:** founder (ganti setelah tim bertambah)

## 1. Sebelum Acara

- [ ] Proyek, brief, dan rundown sudah diisi.
- [ ] Brief sudah dikunci H-3.
- [ ] Termin dan bukti transfer sudah dicek.
- [ ] Link portal dan rundown sudah dikirim ke klien/vendor.
- [ ] Show Director sudah login dan mencoba geser jadwal di staging.
- [ ] Kru sudah di-assign dan link check-in dibagikan.

## 2. Hari-H

1. Buka **Kontrol Rundown** di HP Show Director.
2. Pastikan semua vendor membuka link `/r/{token}`.
3. Jika sesi molor, tekan `+5/+15/+30` pada sesi tersebut.
4. Jika ada perubahan penting, kirim **Broadcast**.
5. Jika vendor kehilangan sinyal, minta mereka tetap di halaman; snapshot terakhir tersimpan.
6. Jika internet venue mati total, gunakan WA broadcast + rundown cetak.

## 3. Insiden Umum

| Insiden | Tindakan |
|---|---|
| Vendor tidak bisa buka link | Cek token/expiry; kirim link baru dari halaman proyek |
| Jadwal tidak update | Minta vendor refresh; cek koneksi; kirim broadcast |
| Salah geser jadwal | Tekan tombol negatif `-5/-15/-30` pada sesi yang sama |
| Pembayaran belum terverifikasi | Cek bukti di halaman proyek; verifikasi manual |
| Website down | Cek Better Stack/Sentry; rollback deployment terakhir |
| Data terlihat lintas EO | Hentikan akses, cek `organization_id`, eskalasi |

## 4. Deployment

1. Merge PR ke `main`.
2. CI harus hijau (setelah workflow scope aktif).
3. Deploy ke staging, smoke test.
4. Deploy production di luar jam acara.
5. Cek `/up`, login, buat proyek, buka portal.
6. Rollback ke commit sebelumnya jika error.

## 5. Backup & Restore

- Backup database harian, retensi 14 hari.
- Backup file storage harian.
- Uji restore bulanan ke staging.
- Dokumentasikan waktu restore dan hasilnya.

Lokal (SQLite):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/backup-database.ps1
powershell -ExecutionPolicy Bypass -File scripts/restore-database.ps1 -Backup storage/backups/ventra-YYYYMMDD-HHMMSS.sqlite
```

Restore test 5 Des 2026: backup SQLite disalin ke database uji, `PRAGMA integrity_check`
mengembalikan `ok`, 3 user dan 13 proyek terbaca. Untuk production gunakan
`pg_dump`/`pg_restore` PostgreSQL dan uji ke staging, bukan langsung ke database
production.

## 6. Monitoring

- Sentry: error aplikasi.
- Better Stack: uptime dan alert.
- Log queue: job WA/payment gagal.
- Alert weekend: WhatsApp ke on-call.

## 7. Eskalasi

1. Cek status page dan log.
2. Jika >15 menit belum pulih, hubungi founder.
3. Jika menyangkut pembayaran, jangan menandai `PAID` manual tanpa bukti.
4. Catat insiden di `todo.md` progress log.
