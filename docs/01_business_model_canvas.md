# 01 — Business Plan & Business Model Canvas (Ventra)

**Produk:** Ventra — Event & Crew Operating System  
**Versi:** 1.0 (Modular Docs)  
**Tanggal:** 5 Desember 2026

## 1. Ringkasan Eksekutif & Masalah Pasar

Industri Event Organizer (EO), Wedding Organizer (WO), dan vendor acara di Indonesia memiliki nilai transaksi besar per proyek (Rp25 juta – Rp300 juta+), namun operasionalnya masih mengandalkan **grup WhatsApp terpecah, *screenshot* Excel, dan cek mutasi manual**.

### Empat Kebocoran Utama Bisnis EO/WO
1. **Kebocoran Margin akibat Revisi Tanpa Batas (*Scope Creep*):** Perubahan *brief* dan jumlah tamu dikirim klien lewat obrolan WA acak tanpa catatan resmi, sehingga memicu drama di Hari-H dan biaya tambahan yang sering ditanggung EO.
2. **Arus Kas Tersendat karena Faktor "Sungkan":** Pemilik EO sering menunda menagih termin DP hingga pelunasan H-7 secara manual ke klien, membuat mereka harus menalangi belanja vendor dari kantong sendiri.
3. **Kekacauan Eksekusi Hari-H (*The Chaos Window*):** *Rundown* dibagikan sebagai gambar Excel; saat satu sesi molor 15–30 menit, jadwal di tangan MC, katering, *sound*, dan fotografer langsung tidak sinkron.
4. **Kru *Freelance* & Profitabilitas Buram:** Rawan *double booking* kru lepas di akhir pekan ramai, dan pemilik baru sadar profit proyeknya tipis setelah acara selesai.

**Solusi Ventra:** Sistem operasi web (*magic link* + PWA) yang menyatukan **kendali kesepakatan & arus kas pra-acara** dengan **kendali eksekusi lapangan Hari-H (*Live Dynamic Rundown*)**.

## 2. Segmentasi Pasar & Buyer Persona

- **Segmen Pembayar Utama (*Sweet Spot*):** Pemilik WO/EO bertumbuh (tim inti 2–10 orang, menangani 2–15 acara/bulan).
- **Segmen Pembayar Sekunder:** Vendor acara mandiri (fotografer/videografer, dekorasi, *sound/lighting*, katering acara).
- **Pengguna Ekosistem Gratis (*Viral Drivers*):** Klien acara, vendor pendukung Hari-H, dan kru *freelance*.

### Buyer Persona Utama
- **Profil:** Pendiri / *Project Manager* WO atau EO (usia 23–40 tahun).
- **Pemicu Beli:** Pernah mengalami insiden Hari-H akibat jadwal tidak sinkron, pernah rugi karena revisi klien tanpa catatan, atau kewalahan menangani >3 acara di satu akhir pekan.
- **Keberatan & Jawaban Ventra:** Takut kru/vendor senior malas instal aplikasi (dijawab dengan ***Zero-Login Magic Link***) dan khawatir biaya bulanan jalan saat bulan sepi (dijawab dengan opsi ***Pay-Per-Event***).

## 3. Business Model Canvas (9 Blok Lengkap)

| Blok BMC | Strategi & Implementasi Ventra |
| :--- | :--- |
| **Customer Segments** | Pembayar utama: WO/EO (2–15 acara/bln). Pembayar sekunder: Vendor mandiri. Pengguna gratis: Klien, vendor Hari-H, dan kru lepas. |
| **Value Propositions** | Kendali proyek terpusat tanpa nambah admin, *Live Auto-Shift Rundown* tanpa *login*, pengunci *brief* H-3 + *Change Request* berbayar, penagihan otomatis WA + QRIS/VA, dan profit bersih *real-time*. |
| **Channels** | *Product-Led Viral Loop* (label *"Powered by Ventra"* di *magic link* Hari-H), komunitas WO/EO daerah, konten studi kasus TikTok/IG Reels, dan kemitraan pengelola *venue*. |
| **Customer Relationships** | *Self-serve freemium* (1 proyek penuh gratis), pendampingan *onboarding* WA untuk 50 EO pertama, dan *operational lock-in* dari database kru & *template rundown*. |
| **Revenue Streams** | Starter (Gratis, 1 proyek), *Pay-Per-Event* (Rp59.000/acara), Pro Langganan (Rp199.000/bln atau Rp1.990.000/thn), komisi transaksi QRIS/VA, serta *split payout* & *event financing* di Tahap 3. |
| **Key Resources** | Arsitektur Web/PWA *mobile-first*, mesin *real-time* WebSocket/SSE + *offline cache*, integrasi WA Business API & *payment gateway*, dan jaringan vendor lintas kota. |
| **Key Activities** | Menjaga *uptime* `99,9%` di jam sibuk akhir pekan, iterasi cepat dari *feedback* *Show Director*, pemeliharaan integrasi WA/pembayaran, dan konversi pengguna viral ke Pro. |
| **Key Partnerships** | *Payment gateway* lokal (Midtrans/Xendit/Duitku), penyedia WA Business API, komunitas WO/EO, pengelola *venue*, dan mitra *fintech*/bank untuk fase ekspansi. |
| **Cost Structure** | Server *cloud* & *realtime broker* (tetap), biaya per pesan WA API & admin *payment gateway* (variabel), *engineering*/UI-UX, dan dukungan akhir pekan (*weekend support*). |

## 4. Analisis Kompetitor & Keunggulan Unik (*Selling Points*)

| Dimensi | Cara Manual (WA + Excel) | Kompetitor Global (HoneyBook, Dubsado) | Alat Umum (Notion, Trello) | **Ventra** |
| :--- | :--- | :--- | :--- | :--- |
| **Eksekusi Hari-H** | *Screenshot* Excel, kacau saat molor | Hanya dokumen statis sebelum acara | Statis, harus edit manual satu-satu | ***Live Auto-Shift Rundown*** — 1 klik geser jadwal *real-time* tanpa *login* |
| **Kesesuaian RI** | Akrab tapi rawan bocor | Berbasis *email*, kartu kredit, mahal | Butuh setup rumit tiap proyek | **Lokal-First:** Notifikasi WA otomatis & bayar QRIS/VA |
| **Kontrol Revisi** | Tercecer di WA | Tidak terhubung ke alur WA klien | Tidak ada pengunci & tagihan | **Kunci *Brief* H-3 + *Change Request*** otomatis tambah tagihan |
| **Kru & Profit** | Cek bentrok manual | Tidak mendukung kru lepas harian | Tidak ada kalkulasi profit | **Deteksi Bentrok Kru + Profit Bersih *Real-Time*** |
| **Efek Viral** | Tidak ada | Nol (hanya internal) | Rendah | **Viral Bawaan:** 1 acara memperkenalkan Ventra ke 5–8 vendor lain |

## 5. Matriks Paket Harga & Simulasi Proyeksi 12 Bulan

### 5.1 Paket Harga

| Fitur | Starter (Gratis) | Pay-Per-Event (Rp59.000/acara) | Pro (Rp199.000/bulan) |
| :--- | :--- | :--- | :--- |
| Proyek Aktif | 1 proyek | 1 proyek penuh | Tidak terbatas |
| *Client Portal* & *Live Rundown* | Ya (label Ventra) | Ya (*White-Label*) | Ya (*White-Label* + *Custom Logo*) |
| Kunci *Brief* & *Change Request* | Ya | Ya | Ya |
| Pembayaran QRIS/VA Otomatis | Ya | Ya | Ya |
| Pengingat Termin WA Otomatis | Manual (*Share link*) | Otomatis (H-7 & H-1) | Otomatis (H-7 & H-1) |
| Manajemen Kru & Profit Proyek | Maks. 5 kru | Tidak terbatas | Tidak terbatas + Rekap Bulanan |

### 5.2 Simulasi Skenario Proyeksi *(Asumsi Target Awal)*

| Metrik | Bulan 3 (Validasi) | Bulan 6 (Traksi Awal) | Bulan 12 (Ekspansi Kota) |
| :--- | :--- | :--- | :--- |
| Total EO/Vendor Terdaftar | 40 akun | 180 akun | 650 akun |
| Pelanggan Berbayar (Pro + *Pay-Per-Event*) | 10 akun | 55 akun | 220 akun |
| Estimasi Pendapatan Bulanan (MRR + Transaksi) | ~Rp2,0 juta | ~Rp10,5 juta | ~Rp42,0 juta |
| Estimasi Biaya Infrastruktur + API WA | ~Rp0,8 juta | ~Rp2,2 juta | ~Rp6,5 juta |
| Margin Kotor Operasional (*Gross Margin*) | ~60% | ~79% | ~84% |

## 6. Playbook Go-To-Market & Mitigasi Risiko

### 6.1 Langkah Akuisisi 50 EO Pertama
1. **5 *Design Partner* (Minggu 1–4):** Akses Pro gratis 3 bulan untuk 5 WO/EO lokal dengan syarat dipakai di minimal 2 acara akhir pekan sambil didampingi tim Ventra di lapangan.
2. **Aktivasi Efek Viral (Bulan 2–3):** Sisipkan ajakan halus di *footer* *Live Rundown* versi gratis agar 5–8 vendor pendukung di setiap acara ikut mencoba.
3. **Konversi & Kemitraan (Bulan 4–6):** Promo *Founding Member* (Rp99.000/bln selama 6 bulan) bagi pengguna aktif dan kemitraan dengan pengelola gedung/*venue*.

### 6.2 Daftar Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| Sinyal internet buruk di gedung resepsi | Tinggi | PWA *offline cache* (IndexedDB) + *auto-resync* saat sinyal pulih |
| *Churn* tinggi saat bulan sepi acara | Sedang–Tinggi | Menyediakan opsi *Pay-Per-Event* di samping langganan bulanan |
| Vendor senior enggan instal aplikasi | Tinggi | Akses *Zero-Login Magic Link* langsung dari klik WhatsApp |
| Biaya WA Business API menggerus margin | Sedang | Notifikasi WA otomatis khusus paket berbayar; paket gratis pakai tombol *Share WA* |
| Kebocoran data kontrak lewat tautan | Tinggi | Token acak 128-bit, opsi PIN 4 digit, dan pemisahan token klien vs. token *rundown* |
