# 05 — Roadmap Pengembangan, Sprint Plan, & QA Checklist — Ventra

**Produk:** Ventra — Event & Crew Operating System  
**Versi:** 1.0 (Modular Docs)  
**Tanggal:** 5 Desember 2026

> **STATUS: HISTORICAL.** Rencana sprint final dan backlog ada di `todo.md`.
> Dokumen ini dipertahankan sebagai catatan awal. Jika ada perbedaan, `00_keputusan_produk.md`,
> `07_technical_design.md`, dan `todo.md` yang berlaku.

## 1. Peta Jalan Evolusi Produk (*Product Roadmap*)

| Fase | Target Waktu | Fokus Utama | Fitur Kunci |
| :--- | :--- | :--- | :--- |
| **Fase 1: MVP (*Single-Player Utility*)** | Bulan 1–2 (8 Minggu) | Operasional inti EO/WO + uji lapangan 5 *design partner* | *Client Portal* (*Magic Link*), Termin QRIS/VA + WA, Kunci *Brief* H-3 & *Change Request*, *Live Dynamic Rundown* (*Auto-Shift* + PWA *Offline*), Manajemen Kru & Profit Proyek. |
| **Fase 2: *Multi-Player Network*** | Bulan 3–8 | Efek viral lintas vendor & monetisasi penuh | Akun khusus vendor pendukung (kalender lintas EO), impor *rundown* dari Excel, galeri *proofing* foto/video + *auto-unlock* pelunasan, rekap laporan keuangan bulanan EO. |
| **Fase 3: *Financial Rail & Ecosystem*** | Bulan 9–18+ | Infrastruktur transaksi & modal usaha acara | *Escrow* & *split payout* otomatis (klien ke EO, vendor, & kru), direktori kru/vendor terverifikasi berdasarkan rekam jejak, dan **talangan modal kerja acara (*event financing*)** bersama mitra *fintech*/bank. |

## 2. Rincian Sprint Pengembangan MVP (8 Minggu)

### Sprint 1 (Minggu 1–2): Fondasi, Autentikasi, & Client Portal Dasar
- **Backend:** Setup repositori, migrasi skema PostgreSQL (10 tabel inti), autentikasi JWT *multi-tenant*, CRUD `event_projects`, dan generator token 128-bit (`client_token` & `rundown_token`).
- **Frontend:** Setup proyek Web/PWA *mobile-first*, halaman *login/register* EO, Dashboard daftar proyek, dan halaman dasar *Single-Link Client Portal* dengan opsi proteksi PIN 4 digit.
- **Target Selesai:** Admin EO dapat membuat proyek dan membagikan tautan portal yang bisa dibuka klien di HP tanpa *login*.

### Sprint 2 (Minggu 3–4): Termin Pembayaran, Kunci Brief, & Change Request
- **Backend:** Modul `payment_terms`, integrasi Midtrans/Xendit (pembuatan QRIS/VA), endpoint *webhook* pembayaran *idempotent* dengan verifikasi *HMAC signature*, serta CRUD `brief_documents` dan `change_requests`.
- **Frontend:** UI pembagian termin, modal bayar QRIS/VA di *Client Portal*, editor *brief* + unggah lampiran *moodboard*, tombol **"Kunci Brief Final"**, dan alur persetujuan *Change Request*.
- **Target Selesai:** Klien dapat membayar termin di lingkungan *sandbox*, status otomatis berubah menjadi `PAID`, dan revisi setelah *brief* terkunci otomatis menambah nominal pelunasan.

### Sprint 3 (Minggu 5–6): *Live Dynamic Rundown* & PWA *Offline Mode*
- **Backend:** CRUD `rundown_items`, transaksi atomik endpoint `PATCH /rundown/shift` (termasuk penanganan lintas tengah malam `+1 hari`), Redis Pub/Sub + WebSocket Broker, dan endpoint *broadcast* darurat.
- **Frontend:** Layar kendali *Show Director* ramah satu tangan (`Mulai`, `+5/+15/+30m`, `Selesai`, `Pesan Darurat`), tampilan *read-only* vendor dengan filter `target_roles`, serta implementasi *Service Worker* + *IndexedDB* untuk *offline cache*.
- **Target Selesai:** Pergeseran jadwal oleh *Show Director* tampil di puluhan perangkat vendor dalam `< 1 detik`, dan tetap terbaca saat koneksi diputus.

### Sprint 4 (Minggu 7–8): Kru *Freelance*, Profit Proyek, Notifikasi WA, & Uji Lapangan
- **Backend:** Modul `crew_members`, `crew_assignments` dengan validasi bentrok tanggal, endpoint *check-in* lokasi, kalkulasi `profit-summary`, serta *background worker* pengingat termin WA (H-7 & H-1) dan kuitansi lunas.
- **Frontend:** Halaman penugasan kru dengan indikator bentrok merah, halaman *check-in* kru di HP, dasbor profit bersih proyek, dan pengaturan *white-label* logo serta kuota paket (`STARTER` vs `PRO`).
- **Target Selesai:** Uji coba langsung (*pilot*) bersama 5 WO/EO *design partner* pada acara akhir pekan nyata.

## 3. Definition of Done (DoD) Tiap Fitur

Sebuah modul dianggap selesai dan siap digabungkan ke *branch* produksi apabila:
1. Seluruh *Acceptance Criteria* pada `02_prd_mvp.md` lulus pengujian otomatis (*unit/integration test*) maupun manual.
2. Tampilan telah diuji pada layar HP berukuran kecil (`360px`) dengan prinsip ramah satu tangan untuk pengguna lapangan.
3. Tidak ada kebocoran data lintas `organization_id` (*multi-tenant isolation check*).
4. *Error handling* dan pesan kesalahan tampil jelas dalam bahasa Indonesia yang ramah pengguna.

## 4. Field QA Testing Checklist (Sebelum Uji Coba Acara Nyata)

### 4.1 Pengujian Beban & *Real-Time* (*Live Rundown*)
- [ ] Simulasi **50–100 koneksi WebSocket simultan** pada 1 acara saat *Show Director* menekan `+15 menit` sebanyak 5 kali beruntun; pastikan latensi `< 1 detik` dan tidak ada urutan sesi yang kacau.
- [ ] Simulasi pergeseran waktu yang melewati pukul `23:59` untuk memastikan penanda `(+1 hari)` tampil benar.
- [ ] Simulasi *Airplane Mode* (memutus sinyal 3 menit) di HP vendor, lalu nyalakan sinyal kembali untuk memastikan banner *Mode Offline* muncul dan jadwal langsung tersinkronisasi ulang (*auto-resync*).

### 4.2 Pengujian Pembayaran & Notifikasi WhatsApp
- [ ] Simulasi *webhook* ganda (*duplicate callback*) dari *payment gateway* untuk memastikan status termin dan pengiriman kuitansi WA hanya dieksekusi 1 kali (*idempotent*).
- [ ] Simulasi pembayaran QRIS kedaluwarsa dan pembuatan ulang kode bayar baru oleh klien.
- [ ] Verifikasi *HMAC signature* menolak *request* palsu ke endpoint `/api/v1/webhooks/payment` dengan HTTP `401/403`.

### 4.3 Pengujian Keamanan & Operasional Kru
- [ ] Memastikan `rundown_token` tidak dapat mengakses data kontrak, termin pembayaran, atau profit proyek.
- [ ] Memastikan *rate limiting* memblokir percobaan *brute-force* PIN 4 digit pada *Client Portal* setelah 5 kali gagal.
- [ ] Memastikan peringatan bentrok kru muncul saat kru yang sama ditugaskan di dua proyek pada tanggal yang sama, dan kalkulasi profit bersih cocok 100% dengan penjumlahan manual.
