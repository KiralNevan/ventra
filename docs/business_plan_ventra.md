# Business Plan & Strategi Bisnis — Ventra

**Produk:** Ventra — Event & Crew Operating System  
**Versi:** 1.0  
**Tanggal:** 5 Desember 2026  
**Fokus Dokumen:** Konsep Bisnis, Business Model Canvas, Keunggulan Kompetitif, Monetisasi, & Strategi Go-To-Market

## 1. Ringkasan Ide & Masalah Pasar

Industri Event Organizer (EO), Wedding Organizer (WO), dan vendor acara di Indonesia memiliki perputaran uang yang besar per proyek, namun operasionalnya masih didominasi oleh **grup WhatsApp yang terpecah-pecah, *screenshot* Excel, dan transfer manual**.

Empat masalah utama yang menghambat pertumbuhan EO/WO:
- **Revisi tidak terkendali:** Perubahan *brief*, jumlah tamu, dan konsep tercecer di obrolan WA sehingga memicu drama di Hari-H dan biaya tambahan yang sering ditanggung sendiri oleh EO.
- **Arus kas tersendat:** Pemilik EO/vendor sering merasa sungkan menagih termin DP hingga pelunasan H-7 secara manual.
- **Kekacauan jadwal Hari-H:** Begitu satu sesi acara molor 15–30 menit, *screenshot* Excel langsung usang dan seluruh vendor (MC, katering, *sound*, fotografer) kehilangan sinkronisasi.
- **Kru *freelance* & margin buram:** Rawan *double booking* kru lepas di akhir pekan ramai, dan pemilik baru sadar profit proyeknya tipis setelah acara selesai.

**Solusi Ventra:** Menyediakan sistem operasi berbasis web (*magic link* + PWA) dan integrasi WhatsApp yang menyatukan **kendali eksekusi Hari-H** (*Live Dynamic Rundown*) dengan **kendali arus kas & profit** (portal klien, kunci revisi berbayar, penagihan otomatis QRIS/VA, dan rekap kru).

## 2. Visi & Peta Jalan Evolusi Bisnis (*Endgame*)

1. **Tahap 1 — *Single-Player Utility* (Bulan 1–6):** Menjadi alat operasional wajib di internal EO/WO untuk menangani 2–3 kali lipat acara tanpa menambah admin.
2. **Tahap 2 — *Multi-Player Network* (Bulan 6–18):** Menjadi standar kolaborasi lintas vendor di tiap kota melalui efek viral *magic link* yang dibuka oleh 5–8 vendor pendukung di setiap acara.
3. **Tahap 3 — *Infrastructure & Financial Rail* (Tahun 2+):** Mengelola jalur pembayaran *split payout* otomatis (klien ke EO, vendor, dan kru), direktori ketersediaan kru/vendor terverifikasi, serta membuka akses **talangan modal kerja acara (*event financing*)** bersama mitra *fintech*/bank berbasis kontrak riil.

## 3. Business Model Canvas (BMC)

### 3.1 Customer Segments
- **Segmen Pembayar Utama:** Pemilik WO dan EO skala kecil–menengah (tim inti 2–10 orang, menangani 2–15 acara/bulan).
- **Segmen Pembayar Sekunder:** Vendor acara mandiri ber-margin tinggi (fotografer/videografer, dekorasi, *sound/lighting*, katering acara).
- **Pengguna Ekosistem (Gratis):** Klien acara (pengantin/korporat), vendor pendukung di Hari-H, dan kru *freelance* yang menjadi penggerak viralitas.

### 3.2 Value Propositions
- **Untuk Pemilik EO/WO:** Kendali proyek menyeluruh dari DP sampai laporan profit bersih, menghemat waktu admin dan mencegah kebocoran margin.
- **Untuk Tim Lapangan & Vendor Hari-H:** *Live Dynamic Rundown* tanpa perlu *login* atau instal aplikasi; satu ketukan menggeser jadwal semua pihak secara *real-time*.
- **Untuk Klien Acara:** Satu *Client Portal* rapi untuk tanda tangan kontrak, kunci *brief*, dan bayar termin QRIS/VA dalam 1 klik.

### 3.3 Channels
- ***Product-Led Viral Loop*:** Label *"Powered by Ventra"* di *Client Portal* dan *Live Rundown* versi gratis yang otomatis dilihat 5–8 vendor lain dan klien di setiap acara.
- **Komunitas & Asosiasi Profesi:** Masuk ke komunitas WO/EO tingkat kota lewat *workshop* gratis manajemen acara dan demo langsung.
- **Konten Edukasi Singkat (TikTok/Instagram Reels):** Konten skenario nyata anak event (cara mengunci revisi klien H-1, cara menghadapi *rundown* molor).
- **Kemitraan *Venue* / Gedung / Hotel:** Rekomendasi ke EO penyewa tempat agar *loading* dan jadwal di lokasi lebih tertib.

### 3.4 Customer Relationships
- **Akuisisi:** *Self-serve freemium* (1 proyek penuh gratis tanpa kartu kredit).
- **Retensi:** *Operational lock-in* dari database kru *freelance*, riwayat proyek, dan *template rundown* yang tersimpan di sistem.
- **Ekspansi:** *Onboarding* langsung via grup WA untuk 50 pengguna awal, lalu *upsell* ke paket *White-Label* (logo sendiri) saat jumlah acara meningkat.

### 3.5 Revenue Streams
Dirancang dengan model *hybrid* agar tahan terhadap sifat musiman bisnis acara:
- **Paket Starter (Gratis):** 1 proyek aktif, menampilkan *branding* *"Powered by Ventra"*.
- **Paket Pro (Langganan):** Rp149.000 – Rp299.000/bulan untuk proyek tak terbatas, *white-label* logo EO, pengingat WA otomatis, dan manajemen kru/profit.
- ***Pay-Per-Event*:** Rp50.000 – Rp75.000 per proyek untuk EO/vendor musiman agar tetap memakai Ventra tanpa takut biaya bulanan saat sepi.
- **Komisi Transaksi:** Biaya layanan ringan per transaksi termin klien melalui QRIS/VA.
- **Tahap 3:** Komisi *split payout* dan *referral fee* pembiayaan modal kerja acara.

### 3.6 Key Resources
- Arsitektur Web/PWA *mobile-first* dan mesin *real-time* (WebSocket/SSE) dengan *offline cache*.
- Integrasi WhatsApp Business API dan *payment gateway* lokal.
- Database *template rundown*, kru lepas, dan efek jaringan lintas vendor.

### 3.7 Key Activities
- Menjaga keandalan *uptime* di jam puncak akhir pekan (Jumat–Minggu).
- Iterasi fitur cepat berdasarkan masukan langsung *Show Director* dan pemilik EO.
- Menjaga keterkiriman notifikasi WA dan rekonsiliasi pembayaran otomatis.
- Mengonversi vendor yang terpapar efek viral *magic link* menjadi pengguna aktif.

### 3.8 Key Partnerships
- **Payment Gateway Lokal:** Midtrans, Xendit, atau Duitku.
- **Penyedia WhatsApp Business API:** Untuk penagihan otomatis dan notifikasi kru.
- **Komunitas WO/EO & Pengelola *Venue*:** Saluran akuisisi terarah.
- **Mitra *Fintech*/Bank (Tahap 3):** Untuk *escrow*, *split payout*, dan pembiayaan acara.

### 3.9 Cost Structure
- Infrastruktur *cloud*, database, penyimpanan *file*, dan *realtime broker*.
- Biaya variabel per pesan WhatsApp Business API dan biaya administrasi *payment gateway*.
- Pengembangan produk (*engineering* & UI/UX).
- Pemasaran komunitas dan dukungan cepat akhir pekan (*weekend support*).

## 4. Analisis Kompetitor & Keunggulan Unik (*Selling Points*)

| Aspek | Kompetitor Global / Umum (HoneyBook, Notion) | Cara Manual (WA + Excel) | Keunggulan Unik Ventra |
| :--- | :--- | :--- | :--- |
| **Eksekusi Hari-H** | Dokumen statis sebelum acara, tidak dipakai di lapangan | *Screenshot* Excel, langsung kacau saat molor | ***Live Auto-Shift Rundown*** — 1 klik geser waktu, semua vendor tersinkron *real-time* tanpa *login* |
| **Revisi & Tagihan** | Berbasis *email* & kartu kredit (tidak cocok di RI) | Tercecer di WA & sungkan menagih manual | **Kunci *Brief* H-3 + Auto-Billing WA & QRIS** — revisi mendadak otomatis jadi *add-on fee* |
| **Biaya Akuisisi (CAC)** | Bergantung pada iklan berbayar terus-menerus | Tidak ada efek jaringan | **Viral Bawaan di Tiap Acara** — 1 EO memakai Ventra mengenalkan produk ke 5–8 vendor lain |
| **Kru & Profit** | Tidak menghitung *fee* kru lepas per proyek | Baru sadar rugi setelah acara selesai | **Deteksi Bentrok Kru + Profit *Real-Time*** — margin bersih terlihat jelas sebelum acara tutup |

## 5. Strategi Go-To-Market (Target 50 EO Pertama)

1. **Validasi & *Design Partner* (Minggu 1–4):** Gandeng 5 WO/EO lokal untuk memakai MVP secara gratis pada acara akhir pekan mereka, sambil mendampingi langsung di Hari-H guna memvalidasi kecepatan *Live Rundown*.
2. **Aktifkan Efek Viral *Magic Link* (Bulan 2–3):** Pastikan setiap tautan *Live Rundown* dan *Client Portal* versi gratis menyertakan tombol ringan *"Buat Rundown Live untuk Acaramu di Ventra"* agar vendor lain di acara yang sama langsung mencoba.
3. **Konversi ke Berbayar (Bulan 3–6):** Tawarkan paket Pro *early-bird* (diskon 50% selama 6 bulan) bagi EO yang sudah menjalankan minimal 2 acara sukses dan ingin memakai logo sendiri (*white-label*).

## 6. Risiko Bisnis & Mitigasi

| Risiko | Dampak | Strategi Mitigasi |
| :--- | :--- | :--- |
| Sinyal internet buruk di gedung resepsi saat Hari-H | *Live Rundown* gagal termuat dan merusak kepercayaan EO | Implementasi PWA *offline cache* agar jadwal terakhir tetap terbaca dan otomatis sinkron saat sinyal kembali |
| EO musiman berhenti langganan saat bulan sepi | *Churn rate* bulanan tinggi | Sediakan opsi *Pay-Per-Event* di samping langganan bulanan |
| Vendor senior enggan ganti kebiasaan dari Excel | Adopsi awal lambat | Sediakan fitur impor cepat dari *template* Excel dan tampilan *magic link* tanpa *login* |
| Biaya pesan WhatsApp API membengkak | Margin paket gratis tergerus | Batasi notifikasi WA otomatis hanya untuk paket Pro/*Pay-Per-Event*; paket gratis memakai tombol *Share to WA* manual |
