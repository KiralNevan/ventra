# 00 — Decision Register & Finalisasi Ide Ventra

**Produk:** Ventra — Event & Crew Operating System
**Versi:** 1.1 (Working decisions)
**Tanggal:** 5 Desember 2026
**Status dokumen:** **FINAL v1.0 (working decisions)** — diputuskan 5 Desember 2026; direview ulang setelah pilot.

> **Catatan:** Keputusan di bawah adalah keputusan kerja untuk membuka jalan
> implementasi. Status `SETUJU` bukan berarti permanen; jika pilot membuktikan
> sebaliknya, ubah menjadi `UBAH` dan catat alasannya.
>
> **Backlog eksekusi:** lihat `../todo.md`.

---

## 1. Cara Pakai Dokumen Ini

Dokumen ini adalah **satu-satunya tempat** untuk mengunci keputusan produk
sebelum PRD dan arsitektur dianggap final.

Untuk setiap keputusan:

1. Baca pertanyaan, pilihan, dan rekomendasinya.
2. Isi status:
   - **`SETUJU`** — keputusan dikunci dan dipakai di PRD.
   - **`UBAH`** — arahnya setuju, tetapi detailnya diganti. Tulis alternatifnya
     di kolom **Catatan**.
   - **`TUNDA`** — belum diputuskan. Jangan dimasukkan ke Sprint 1.
3. Setelah semua keputusan `SETUJU` atau `UBAH`, perbarui:
   - `prd_teknis_ventra.md`
   - `03_arsitektur_database_api.md`
   - `05_roadmap_sprint_qa.md`
   - `06_payment_architecture.md`
4. Dokumen ini menjadi **source of truth** jika ada perbedaan dengan dokumen
   lain.

> Prinsip: **lebih baik menunda fitur daripada membangun fitur yang salah.**

---

## 2. Prinsip yang Sudah Dikunci

| ID | Prinsip | Keputusan | Status |
|---|---|---|---|
| **P-01** | Bentuk produk | Web app + PWA, bukan aplikasi native | `SETUJU` |
| **P-02** | Stack utama | Laravel + React/Inertia + PostgreSQL + Redis; Rust untuk realtime | `SETUJU` |
| **P-03** | Dana klien | Ventra **tidak** menampung dana klien; dana masuk ke EO | `SETUJU` |
| **P-04** | Gateway | Midtrans untuk tagihan Ventra; manual untuk pilot klien→EO; Xendit XenPlatform setelah validasi | `SETUJU` |
| **P-05** | Fokus MVP | Alat operasional EO/WO, bukan marketplace/vendor directory | `SETUJU` |
| **P-06** | Bahasa & mata uang MVP | Bahasa Indonesia, IDR, WIB | `SETUJU` |

---

## 3. Ringkasan 10 Keputusan Inti

| ID | Keputusan | Rekomendasi | Status |
|---|---|---|---|
| **D-01** | Segmen beachhead | Wedding WO/EO di Jakarta | `SETUJU` |
| **D-02** | Positioning utama | Live Rundown sebagai wedge | `SETUJU` |
| **D-03** | MVP in/out | 10 fitur masuk, 2 opsional, 5 ditunda | `SETUJU` |
| **D-04** | Harga & paket | Starter / PPE Rp59k / Pro Rp199k | `SETUJU` |
| **D-05** | Tenant & visibilitas | Satu DB, organizations + memberships | `SETUJU` |
| **D-06** | Data entry & adopsi | Import Excel + copy event | `SETUJU` |
| **D-07** | Realtime & offline | SSE + snapshot versioned; Rust target, Reverb fallback | `SETUJU` |
| **D-08** | Change request | Dual approval + bayar dulu | `SETUJU` |
| **D-09** | Legal & kontrak | PDF + klik setuju, bukan e-sign | `SETUJU` |
| **D-10** | Metrik pilot | 5 EO, 10 acara, 80% vendor | `SETUJU` |

---

## 4. Detail Keputusan

### D-01 — Segmen Beachhead

**Pertanyaan:** Siapa pelanggan pertama yang dilayani secara eksklusif selama
pilot?

**Pilihan:**

- **A. Wedding WO/EO di satu kota.** Pain paling akut, vendor padat, semua
  keputusan di tangan owner.
- **B. Corporate EO.** Budget lebih besar, event berulang, tapi sales cycle
  panjang dan sering minta integrasi.
- **C. Keduanya sekaligus.** Cepat terlihat besar, tapi template, bahasa, dan
  GTM jadi kabur.

**Rekomendasi:** **A — wedding WO/EO di Jakarta**, 5 design partner,
masing-masing minimal 2 acara. Ganti ke kota domisili jika jaringan di sana
lebih kuat.

**Alasan:**

- *Chaos window* Hari-H paling terasa di wedding.
- Vendor (MC, katering, dekor, sound, foto) selalu hadir dan menjadi loop viral.
- Owner adalah decision-maker; tidak perlu procurement.
- Pay-Per-Event cocok untuk musim sepi.

**Konsekuensi jika diubah:** template rundown, copy landing page, dan daftar
vendor awal harus dibuat ulang. Corporate butuh fitur approval dan audit yang
berbeda.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-02 — Positioning Utama

**Pertanyaan:** Apa janji utama Ventra di landing page dan sales pitch?

**Pilihan:**

- **A. Live Rundown-first.** “Satu klik geser jadwal, semua vendor langsung
  sinkron.”
- **B. Cash Flow/Brief-first.** “Kunci brief H-3 dan tagih revisi otomatis.”
- **C. Dua-duanya sama kuat.** Pesan jadi kabur.

**Rekomendasi:** **A sebagai wedge, B sebagai retensi.**

Tagline kerja:

> “Ventra menjaga rundown acara tetap sinkron di Hari-H, dan mengunci brief
> supaya revisi tidak jadi gratis.”

**Alasan:** Live Rundown paling mudah didemokan dan paling terasa saat acara.
Kunci brief + pembayaran adalah alasan mereka tetap bayar setelah acara selesai.

**Konsekuensi jika diubah:** struktur landing page, demo onboarding, dan
urutan fitur Sprint 1 berubah.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-03 — MVP In/Out

**Pertanyaan:** Fitur mana yang benar-benar masuk 8 minggu pertama?

| Fitur | MVP? | Catatan |
|---|---|---|
| Auth, organisasi, role | ✅ | Pondasi |
| Proyek + client portal magic link | ✅ | Termasuk PIN opsional |
| Brief + kunci H-3 + change request | ✅ | Dual approval |
| Live rundown + filter role + broadcast | ✅ | Core wedge |
| PWA offline read-only | ✅ | Snapshot terakhir |
| Invoice Ventra + Midtrans | ✅ | Revenue Ventra |
| Upload bukti transfer manual | ✅ | Pilot klien→EO |
| Kru + deteksi bentrok | ✅ | Tanpa GPS check-in |
| Profit sederhana | ✅ | Pisahkan kas masuk vs profit |
| Import Excel/CSV rundown | ✅ | **Non-negotiable** untuk adopsi |
| Auto WA reminder | ⚠️ | Manual share dulu |
| White-label logo kustom | ⚠️ | Bisa menyusul di Pro |
| GPS check-in kru | ❌ | Tunda |
| Vendor account/directory | ❌ | Tunda |
| Split payout Xendit | ❌ | Tunda |
| E-signature | ❌ | Cukup PDF + klik setuju |
| Event financing | ❌ | Fase 3 |

**Rekomendasi:** korbankan GPS check-in, auto WA, vendor directory, split payout,
e-signature, dan event financing. Jangan korbankan import Excel.

**Konsekuensi jika diubah:** setiap fitur yang ditambahkan ke MVP memotong waktu
dari Live Rundown — fitur yang paling menentukan diferensiasi.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-04 — Harga & Paket

**Pertanyaan:** Berapa harga final dan apa isi tiap paket?

| Paket | Harga | Isi |
|---|---|---|
| **Starter** | Gratis | 1 proyek aktif, branding Ventra |
| **Pay-Per-Event** | Rp59.000/acara | 1 proyek penuh, white-label |
| **Pro** | Rp199.000/bln atau Rp1.990.000/thn | Proyek tak terbatas, logo kustom |
| **Komisi transaksi** | 0% saat pilot; 0,5% setelahnya | Dipotong dari pembayaran klien |

**Definisi yang harus disepakati:**

- **Proyek aktif** = status `DRAFT` atau `ACTIVE`. Proyek `COMPLETED` atau
  `CANCELLED` tidak dihitung.
- Starter: 1 proyek aktif + arsip read-only. Tidak bisa mengakali kuota dengan
  archive/unarchive.
- Limit tercapai: tampilkan pilihan upgrade atau PPE; jangan auto-charge.
- Refund PPE: tidak ada setelah acara dimulai.
- Refund Pro: tidak pro-rata; batalkan perpanjangan berikutnya.
- Design partner: gratis 3 bulan, lalu diskon 50% selama 6 bulan.
- Harga belum termasuk PPN jika nanti Ventra PKP.

**Rekomendasi:** kunci angka di atas. Jangan memakai rentang harga di materi
jualan.

**Konsekuensi jika diubah:** proyeksi 12 bulan, margin, dan materi GTM harus
dihitung ulang.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-05 — Tenant, Role, & Visibilitas Data

**Pertanyaan:** Bagaimana data organisasi dipisahkan, dan siapa boleh melihat apa?

**Rekomendasi model:**

- Satu database, tabel `organizations` + `memberships`.
- User bisa tergabung di lebih dari satu organisasi (agency/side brand).
- Client, vendor, dan kru bukan `users`; mereka mengakses lewat magic link.

| Role | Akses |
|---|---|
| **Owner** | Semua data organisasi, billing, profit |
| **Admin** | Operasional, proyek, kru, pembayaran; tanpa perubahan billing |
| **Show Director** | Rundown penuh saat Hari-H; tanpa billing/profit |
| **Klien** | Kontrak, termin, brief, change request; tanpa fee kru/profit |
| **Vendor** | Hanya sesi dengan role-nya, **difilter di server** |
| **Kru** | Penugasan dan fee miliknya sendiri |

**Aturan penting:**

- Filter vendor tidak boleh hanya di UI. Kalau vendor bisa mengganti filter dan
  melihat semua sesi, itu kebocoran data.
- Client portal tidak pernah menampilkan fee kru, harga vendor, atau profit EO.
- Show Director tidak bisa mengubah nominal kontrak atau termin.

**Konsekuensi jika diubah:** skema auth, middleware, dan seluruh query proyek
harus disesuaikan. Database-per-tenant akan mempersulit admin lintas EO dan
reporting — hindari untuk MVP.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-06 — Data Entry & Adopsi

**Pertanyaan:** Bagaimana rundown masuk ke Ventra, dan bagaimana vendor/klien
mau memakainya?

**Rekomendasi alur:**

1. **Admin EO** membuat proyek dan menyusun rundown.
2. Tersedia **import Excel/CSV** dengan template kolom:
   `order, session, start, end, roles, notes`.
3. Tersedia **“copy dari acara sebelumnya”**.
4. Tersedia template per jenis acara: wedding, corporate, birthday.
5. **Show Director** hanya menggeser jadwal saat Hari-H.
6. Vendor menerima link WA; tidak perlu install.
7. Klien menerima link portal via WA; portal untuk detail, approval, dan bayar.

**Aturan adopsi:**

- Jangan memaksa vendor membuat akun.
- Jangan memaksa klien login.
- Sediakan QR code di venue sebagai fallback akses rundown.
- Sediakan tombol “Salin link WA” untuk EO.

**Rekomendasi:** import Excel/CSV masuk MVP. Tanpa ini, EO akan menunda migrasi
dari Excel.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-07 — Kontrak Realtime & Offline

**Pertanyaan:** Apa yang terjadi saat sinyal jelek, halaman ditutup, atau jadwal
molor?

**Rekomendasi kontrak:**

- **Transport:** SSE satu arah dari server ke vendor; perintah Show Director
  lewat REST.
- **Rust gateway:** target untuk SSE; Laravel Reverb hanya fallback jika
  timebox Rust gagal.
- **Show Director:** harus online untuk menggeser jadwal.
- **Vendor:** boleh offline; melihat snapshot terakhir.
- **Resync:** berdasarkan `version`/`Last-Event-ID`, bukan menimpa buta.
- **Halaman ditutup:** update tidak masuk; EO bisa kirim WA broadcast berisi
  link.
- **Shift:** geser semua sesi setelah sesi yang molor; sesi dengan penanda
  `fixed_anchor` tidak ikut bergeser.
- **Undo:** tersedia 5 menit setelah shift.
- **Lintas tengah malam:** tampilkan penanda `(+1 hari)`.

**Rekomendasi:** kunci aturan ini sebelum membangun. Perbedaan asumsi di sini
biasanya menghasilkan bug yang baru ketahuan saat acara berlangsung.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-08 — Change Request & Pembayaran

**Pertanyaan:** Bagaimana revisi setelah brief dikunci diperlakukan?

**Rekomendasi aturan:**

- Klien atau EO boleh membuat change request.
- EO menetapkan `extra_fee` dan deskripsi.
- Perubahan berlaku hanya jika **EO dan klien menyetujui**.
- Jika klien belum membayar, perubahan tidak dieksekusi; acara tetap memakai
  brief lama.
- Tagihan tambahan masuk ke termin pelunasan terakhir. Jika semua termin sudah
  lunas, buat termin baru.
- Setelah H-3, semua perubahan adalah change request; tidak ada edit langsung.
- Jika tanggal acara berubah, EO bisa membuka lock dengan audit log.
- Semua approval menyimpan siapa, kapan, dan dari IP mana.

**Rekomendasi:** dual approval + bayar dulu. Ini melindungi EO dari scope creep
tanpa memblokir acara.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

### D-09 — Legal, Kontrak, & Aliran Dana

**Pertanyaan:** Bagaimana kontrak disetujui, dan bagaimana uang bergerak?

**Rekomendasi:**

- **Kontrak MVP:** upload PDF + klien klik “Setuju” + timestamp/IP. E-signature
  resmi menyusul.
- **Dana klien:** langsung ke EO. Pilot memakai transfer manual + upload bukti.
- **Skala:** Xendit XenPlatform (sub-account + split payment). Ventra tidak
  menampung dana klien.
- **Biaya gateway:** ditanggung EO untuk pembayaran klien; ditanggung Ventra
  untuk tagihan langganan.
- **Dokumen wajib:** Terms of Service, Privacy Policy, Design Partner Agreement,
  kebijakan refund.
- **UU PDP:** consent nomor WA klien, consent GPS kru, retensi data, hak hapus.
- **Pajak:** receipt sederhana dulu; e-Faktur/PPN menyusul jika Ventra PKP.

**Status:** `SETUJU` — prinsip dana sudah disepakati; detail kontrak/legal
disiapkan sebelum invoice berbayar pertama.

**Catatan:** ________________________________________________

---

### D-10 — Metrik Pilot & Janji Operasional

**Pertanyaan:** Kapan pilot dianggap berhasil, dan apa yang dijanjikan ke EO?

**Metrik success:**

| Metrik | Target |
|---|---|
| EO aktif | 5 |
| Acara berjalan | 10 |
| Vendor membuka live rundown | ≥ 80% |
| Update shift terkirim | ≥ 95% dalam <1 detik |
| Acara memakai minimal 1 change request | ≥ 50% |
| Termin dibayar tepat waktu / H+3 | ≥ 80% |
| EO menyatakan mau bayar | 3 |
| EO benar-benar membayar | ≥ 1 |
| NPS operator | ≥ 40 |

**Janji operasional:**

- Support weekend: Jumat 17.00–Minggu 23.00 WIB.
- Respons WhatsApp <15 menit pada jam support.
- Uptime target 99,9%; backup harian; data bisa diekspor.
- Siapa yang jaga WhatsApp Sabtu malam? **Tentukan nama, bukan “tim”.**

**Kill criteria:** jika setelah 10 acara vendor open rate <50% dan tidak ada EO
yang mau membayar, jangan tambah fitur. Wawancara ulang dan pertimbangkan pivot
ke corporate atau ke alat rundown murni.

**Status:** `SETUJU`

**Catatan:** ________________________________________________

---

## 5. Appendix A — Keputusan Eksekusi

Keputusan ini boleh diambil setelah 10 keputusan inti, tetapi sebelum Sprint 1.

| ID | Keputusan | Keputusan Final | Status |
|---|---|---|---|
| **E-01** | Template Laravel | **Official Laravel React Starter Kit v1.0.1** (Laravel 12/PHP 8.2) + layer `organizations`/`memberships` sendiri; upgrade ke Laravel 13 saat runtime 8.4 siap | `SETUJU` |
| **E-02** | Hosting | **Railway region Singapore** untuk web + worker + Redis + Postgres; Rust service sebagai service terpisah | `SETUJU` |
| **E-03** | Provider WhatsApp | **Fonnte/Wablas** untuk pilot di balik interface `WhatsAppGateway`; migrasi ke Meta Cloud API untuk produksi/scale | `SETUJU` |
| **E-04** | Domain & brand | **ventra.id** (verifikasi ketersediaan) + handle sosial `@ventra.id`; nama tetap Ventra | `SETUJU` |
| **E-05** | Badan hukum | **PT/CV** disiapkan sebelum invoice berbayar pertama; design partner agreement untuk pilot | `SETUJU` |
| **E-06** | Monitoring | **Sentry** + **Better Stack** (uptime, log, alert) | `SETUJU` |
| **E-07** | Support channel | **WhatsApp Business** + knowledge base (Notion/HelpKit) | `SETUJU` |
| **E-08** | Backup | Harian, retensi **14 hari**, uji restore bulanan | `SETUJU` |

---

## 6. Appendix B — Kontradiksi Dokumen yang Harus Dibereskan

| Isu | Sekarang | Setelah keputusan |
|---|---|---|
| Harga | Rp59k/Rp199k vs Rp50–75k/Rp149–299k | Pakai D-04 |
| Dokumen 02 & 04 | Tidak ada, tetapi dirujuk | Buat atau perbaiki referensi |
| Endpoint rundown | `/projects/{id}` vs `/events/{id}` | Pilih satu |
| URL portal | `slug` vs `client_token` | Pilih satu |
| Profit | Kas masuk vs profit proyek | Pisahkan dua metrik |
| Dual approval | Disebut di PRD, tidak ada di skema | Tambah kolom/tabel approval |
| Token magic link | Tidak ada expiry | Tambah expiry + rotasi |
| Show Director | User login vs magic link | Pilih salah satu |
| Business plan | Dua dokumen tumpang tindih | Jadikan satu induk |

---

## 7. Appendix C — Checklist Finalisasi

- [ ] D-01 sampai D-10 berstatus `SETUJU` atau `UBAH`.
- [ ] Semua catatan `UBAH` sudah ditulis alternatifnya.
- [ ] Harga di semua dokumen sudah satu angka.
- [ ] MVP in/out sudah sesuai D-03.
- [ ] Role & visibilitas data sudah sesuai D-05.
- [ ] Aturan realtime/offline sudah sesuai D-07.
- [ ] Kebijakan change request sudah sesuai D-08.
- [ ] Dokumen legal minimum sudah disiapkan.
- [ ] Metrik pilot dan kill criteria sudah disepakati.
- [ ] Template Laravel dipilih.
- [ ] Baru setelah itu: scaffold repo dan Sprint 1.

---

## 8. Sign-Off

| Keputusan | Disetujui oleh | Tanggal | Catatan |
|---|---|---|---|
| D-01 | | | |
| D-02 | | | |
| D-03 | | | |
| D-04 | | | |
| D-05 | | | |
| D-06 | | | |
| D-07 | | | |
| D-08 | | | |
| D-09 | | | |
| D-10 | | | |

---

**Setelah dokumen ini selesai:** update PRD, arsitektur, roadmap, dan payment
doc. Jangan mulai coding sebelum ada satu versi yang konsisten.
