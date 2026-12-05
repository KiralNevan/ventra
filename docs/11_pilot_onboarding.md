# Pilot Onboarding Kit

Panduan operasional untuk 5 EO/WO pilot pertama.

## 1. Sebelum pilot

- [ ] Buat organisasi EO dan undang owner/admin.
- [ ] Aktifkan 2FA untuk owner/admin di `/settings/two-factor`.
- [ ] Pastikan email verifikasi aktif dan domain pengirim email production sudah benar.
- [ ] Set `WHATSAPP_DRIVER=fonnte` + `FONNTE_TOKEN`, atau `wablas` + token WABLAS.
- [ ] Set `REALTIME_DRIVER=rust`, jalankan `rust-gateway`, dan isi `REALTIME_SECRET` yang sama di kedua sisi.
- [ ] Pastikan Redis aktif untuk gateway (`REDIS_URL`).
- [ ] Cek kuota paket di `/settings/billing`.
- [ ] Backup database dan uji restore ke database sementara.
- [ ] Isi kontak support dan jalur eskalasi di `docs/08_runbook.md`.

## 2. Onboarding EO (30 menit)

1. Login dan ganti password.
2. Buat proyek nyata pertama.
3. Isi brief, termin, dan import rundown CSV.
4. Salin link portal klien dan link rundown.
5. Praktik Show Director: +5/+15/+30, fixed anchor, broadcast.
6. Tunjukkan halaman Tagihan, Audit, WA Outbox, Analytics, dan Data.

Checklist setelah sesi:

- [ ] EO bisa membuat proyek sendiri.
- [ ] Minimal satu proyek punya termin dan rundown.
- [ ] EO tahu cara mengirim ulang link ke vendor.
- [ ] EO tahu cara mengunggah bukti transfer dan verifikasi manual.
- [ ] EO tahu cara mengekspor data.

## 3. Panduan vendor (kirim H-2)

> Halo, berikut link rundown acara. Buka dari HP. Jadwal akan diperbarui otomatis
> saat Show Director menggeser sesi atau mengirim broadcast. Jika sinyal putus,
> halaman menampilkan snapshot terakhir. Jika tetap tidak bisa dibuka, hubungi EO.

- [ ] Link dibuka minimal oleh 80% vendor.
- [ ] Vendor memfilter peran sesuai tugasnya.
- [ ] Vendor tidak menerima catatan internal atau data pembayaran.
- [ ] QR venue dicetak dari halaman proyek → **QR Rundown**.

## 4. Hari-H

- [ ] Show Director membuka `/projects/{id}/rundown/control` di laptop.
- [ ] HP vendor membuka link rundown.
- [ ] Tes satu shift +5 dan satu broadcast sebelum acara dimulai.
- [ ] Pantau banner broadcast dan status sesi.
- [ ] Jika internet venue mati: gunakan WhatsApp broadcast + rundown cetak/QR.
- [ ] Setelah acara: tandai proyek selesai dan cek profit final.

## 5. Setelah acara

- [ ] Cek audit log untuk aksi sensitif.
- [ ] Cek analytics: rundown open, unique viewer, WA terkirim/gagal.
- [ ] Ekspor proyek/rundown/audit/WA ke CSV jika diperlukan.
- [ ] Catat feedback EO.
- [ ] Review metrik pilot di `todo.md` bagian 11.

## 6. Eskalasi

| Situasi | Tindakan |
|---|---|
| Gateway realtime mati | Halaman otomatis fallback ke polling 5 detik; cek `/health` gateway dan Redis |
| WA gagal | Cek status di `/settings/whatsapp`, retry, lalu gunakan tombol salin link manual |
| Pembayaran Midtrans gagal | Cek webhook dan `payment_transactions`; fallback transfer manual |
| Data hilang | Hentikan penulisan, restore backup terakhir, catat insiden di audit log manual |
| Akun owner compromise | Nonaktifkan 2FA sementara, reset password, rotate semua token proyek |

## 7. Batasan pilot

- Belum ada escrow; Ventra tidak menampung dana klien.
- Deteksi double-booking kru hanya dalam satu organisasi.
- Replay `Last-Event-ID` di gateway belum menyimpan histori; client polling adalah
  jalur pemulihan.
- Staging, Sentry, Better Stack, KYC Midtrans, dan badan hukum tetap membutuhkan
  akun/verifikasi eksternal.
