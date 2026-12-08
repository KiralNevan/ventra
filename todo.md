# TODO — Ravlo MVP Execution Plan

**Status:** Active
**Last updated:** 5 Desember 2026
**Model kerja:** Pilot-first **9 minggu** (Phase 0 + 4 sprint); full backlog setelah pilot

> **Progress 5 Des 2026:** fitur inti pilot dan post-pilot internal sudah
> diimplementasikan: billing/kuota/PDF, WA outbox+scheduler, QR+open tracking,
> analytics internal, audit log, 2FA, export+retensi, PWA/IndexedDB, dan Rust
> SSE gateway. Sisa utama adalah staging, domain, Sentry/Better Stack, KYC,
> badan hukum, dan pentest eksternal.
**Sumber kebenaran:**

1. `docs/00_keputusan_produk.md` — keputusan produk
2. `docs/07_technical_design.md` — desain teknis
3. `docs/06_payment_architecture.md` — pembayaran
4. `docs/03_arsitektur_database_api.md` — database & API awal
5. `docs/prd_teknis_ravlo.md` — requirement produk

> Jika ada konflik antar dokumen, urutan di atas yang berlaku.
> `docs/05_roadmap_sprint_qa.md` berstatus **historical** dan bukan acuan sprint.

## Cara Pakai

- `[ ]` belum dikerjakan
- `[~]` sedang dikerjakan
- `[x]` selesai
- `[!]` blocked — tulis alasannya di kolom catatan

Aturan:

1. Jangan mulai task kalau **Definition of Ready** belum terpenuhi.
2. Setiap task harus punya acceptance criteria yang bisa diuji.
3. Update status dan progress log setiap akhir hari.
4. Keputusan baru harus masuk ke **Open Decisions Register** dulu, baru
   diimplementasikan.
5. Jangan menambah fitur ke sprint tanpa memindahkan task lain keluar.
6. Sisakan 20% buffer tiap sprint; task yang tidak selesai dipindah, bukan ditumpuk.

**Estimasi:** S = ≤1 hari, M = 2–3 hari, L = 4–5 hari.

---

## Scope Reality Check

Backlog ini berisi 87 task. Untuk 1 developer, menyelesaikan semuanya dalam
8 minggu tidak realistis. Keputusan:

- **Pilot-first: 9 minggu** — Phase 0 (1 minggu) + 4 sprint (8 minggu).
- Task yang ditunda tetap ada di tabel sebagai backlog, tetapi **tidak
  dihitung** untuk pilot.
- Setelah pilot, lanjut ke **Post-Pilot Backlog** di bagian 16.

Yang ditunda dari pilot:

| Task | Alasan |
|---|---|
| P0-12 OpenAPI skeleton | Frontend memakai Inertia; API internal belum perlu |
| S2-12 Billing page + pilihan paket | 5 design partner bisa di-invoice manual |
| S2-13 Quota & feature gates | Kuota bisa dijaga manual saat pilot |
| S2-14 Invoice & kuitansi PDF | Bisa dibuat manual/admin |
| S3-12 QR code rundown | Link WA cukup untuk pilot |
| S3-13 Track rundown open | Bisa diukur manual dari feedback |
| S4-05 WA outbox | Pilot pakai “Salin link WA” |
| S4-06 WA templates + scheduler | Reminder manual oleh EO |
| X-11 Product analytics | Metrik pilot diukur manual |

Yang **tetap wajib** untuk pilot: auth/tenant, portal, import, termin, manual
proof, brief lock, CR, live rundown, SSE, PWA offline, crew, profit, backup,
support runbook, dan legal minimum.

---

## 0. Finalisasi Plan

- [x] D-01 sampai D-10 dikunci di `docs/00_keputusan_produk.md`
- [x] E-01 sampai E-08 dikunci
- [x] Technical design `docs/07_technical_design.md` dibuat
- [x] Payment module `app/Payments` dibuat dan lolos 5 test
- [x] Dokumen PRD/03/05 diberi catatan sumber kebenaran
- [x] `todo.md` dibuat sebagai backlog eksekusi
- [x] Repo Laravel di-scaffold
- [x] Sprint 1 dimulai

### 0.1 Keputusan Produk yang Sudah Dikunci

| ID | Keputusan |
|---|---|
| D-01 | Wedding WO/EO di Jakarta, 5 design partner |
| D-02 | Live Rundown sebagai wedge; brief + pembayaran sebagai retensi |
| D-03 | 10 fitur masuk MVP, 2 opsional, 5 ditunda |
| D-04 | Starter gratis; PPE Rp59k; Pro Rp199k/bln atau Rp1,99jt/thn; komisi 0,5% setelah pilot |
| D-05 | Satu DB, `organizations` + `memberships`; client/vendor/kru via magic link |
| D-06 | Admin menyusun rundown; import Excel/CSV wajib |
| D-07 | SSE + snapshot versioned; Rust gateway target, Reverb fallback |
| D-08 | CR dual approval + bayar dulu; belum bayar = brief lama |
| D-09 | Kontrak PDF + klik setuju; Ravlo tidak menampung dana klien |
| D-10 | Pilot 5 EO, 10 acara, 80% vendor buka rundown, 3 EO mau bayar |

### 0.2 Keputusan Eksekusi yang Sudah Dikunci

| ID | Keputusan |
|---|---|
| E-01 | Official Laravel React Starter Kit v1.0.1 + layer organisasi sendiri; Laravel 12/PHP 8.2 dulu |
| E-02 | Railway region Singapore |
| E-03 | Fonnte/Wablas untuk pilot; Meta Cloud API untuk scale |
| E-04 | Domain `ravlo.id` (cek ketersediaan) |
| E-05 | PT/CV sebelum invoice berbayar pertama |
| E-06 | Sentry + Better Stack |
| E-07 | WhatsApp Business + knowledge base |
| E-08 | Backup harian, retensi 14 hari, restore test bulanan |

### 0.3 Aturan yang Tidak Boleh Dilanggar

- Ravlo tidak menampung dana klien.
- `PAID` hanya dari webhook terverifikasi atau konfirmasi admin.
- Vendor tidak boleh melihat sesi di luar role-nya.
- Klien tidak boleh melihat fee kru, harga vendor, atau profit.
- `rundown_token` tidak boleh mengakses data pembayaran.
- Semua query tenant wajib ter-scope `organization_id`.
- Semua aksi sensitif masuk audit log.
- Tidak ada fitur baru sebelum pilot selesai.

---

## 1. Phase 0 — Setup & Plan Freeze

Target: selesai sebelum Sprint 1. Tidak ada fitur produk di fase ini.

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [~] | P0-01 | Verifikasi domain `ravlo.id` dan handle sosial | Domain/handle tersedia atau fallback dipilih | E-04 | S |
| [x] | P0-02 | Scaffold Laravel 12 + Official React Starter Kit v1.0.1 | `php artisan serve` jalan; halaman auth tampil; repo terinisialisasi | E-01 | S |
| [~] | P0-03 | Konfigurasi PostgreSQL, Redis, queue, storage | Migration awal jalan; queue worker jalan; file storage bisa upload | P-02 | S |
| [x] | P0-04 | Verifikasi modul payment `app/Payments` | `PaymentFlowTest` lulus; route webhook terdaftar | D-09 | S |
| [~] | P0-05 | Setup CI: lint, test, build | GitHub Actions hijau untuk push pertama | — | S |
| [ ] | P0-06 | Setup staging Railway + SSL | Staging bisa diakses via HTTPS | E-02 | S |
| [ ] | P0-07 | Setup Sentry + Better Stack | Error test muncul di Sentry; uptime monitor aktif | E-06 | S |
| [ ] | P0-08 | Design token & UI kit | Warna, font, spacing, komponen dasar terdokumentasi | — | M |
| [ ] | P0-09 | Seed data & akun demo | 2 organisasi, 3 user, 2 proyek demo | — | S |
| [ ] | P0-10 | Konvensi API & error format | Dokumen singkat: response, error, pagination, auth | — | S |
| [x] | P0-11 | Konvensi audit log & file access | Tabel audit, signed URL, aturan akses file | D-05 | S |
| [ ] | P0-12 | Skeleton OpenAPI/Scramble (post-pilot) | `/docs/api` atau file OpenAPI bisa dibuka | — | S |
| [ ] | P0-13 | Wireframe 5 layar utama | Dashboard, proyek, portal, Show Director, vendor | — | M |
| [ ] | P0-14 | Draft runbook support | Jam support, eskalasi, kontak, checklist acara | D-10 | S |
| [ ] | P0-15 | Checklist legal minimum | ToS, privacy, design partner agreement, refund | D-09 | S |
| [~] | P0-16 | Email transaksional | Provider (Resend/Postmark/SES) aktif; verifikasi, reset, undangan terkirim | S1-01 | S |

**Exit criteria Phase 0:**

- Staging bisa diakses.
- Auth dasar dan database jalan.
- Payment module terpasang.
- Wireframe dan konvensi API disetujui.
- Tidak ada blocker environment (PHP, Redis, Postgres, domain).

---

## 2. Sprint 1 — Foundation & Portal Shell

Target: EO bisa membuat proyek, mengimpor rundown, dan membagikan portal.

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [x] | S1-01 | Auth email/password + Google | Register, login, logout, verifikasi email, reset password; Google login jalan | D-05 | M |
| [x] | S1-02 | Organizations, memberships, roles | User bisa punya >1 organisasi; role owner/admin/show_director; undangan anggota | D-05 | M |
| [x] | S1-03 | Tenant isolation | Global scope + policy; test user org A tidak bisa akses org B | D-05 | M |
| [~] | S1-04 | Project CRUD + status | Buat/edit/arsip proyek; tanggal, venue, nilai kontrak, timezone | D-01 | M |
| [x] | S1-05 | Magic link generator | `client_token`, `rundown_token`, `checkin_token`; hash di DB; expiry; rotasi | D-05 | M |
| [x] | S1-06 | PIN portal + rate limit | PIN 4 digit Argon2; 5 gagal = lock 15 menit; test | D-05 | S |
| [x] | S1-07 | Client portal shell | Halaman publik menampilkan ringkasan proyek dan status; tanpa login | D-02 | M |
| [x] | S1-08 | Upload kontrak & moodboard | File tersimpan; signed URL; hanya org terkait yang bisa akses | D-09 | M |
| [x] | S1-09 | Import CSV + XLSX rundown | Template, validasi, commit; error baris jelas | D-06 | M |
| [x] | S1-10 | Copy dari acara sebelumnya | Duplikasi rundown + item; tanggal disesuaikan | D-06 | S |
| [x] | S1-11 | Dashboard + daftar proyek | Filter status; empty state; responsive 360px | D-02 | M |
| [x] | S1-12 | Test Sprint 1 | Auth, tenant isolation, token, PIN, import | — | M |
| [x] | S1-13 | Landing page + pricing + signup CTA | Halaman publik menjelaskan Ravlo, paket, dan CTA daftar | D-02 | M |
| [x] | S1-14 | Onboarding organisasi pertama | Setelah daftar, user membuat organisasi + proyek pertama | D-05 | S |
| [ ] | S1-15 | Deploy Sprint 1 ke staging | Smoke test manual lulus; tidak ada error di Sentry | — | S |

**Exit criteria Sprint 1:**

- EO bisa daftar, membuat organisasi, membuat proyek.
- EO bisa import rundown dari Excel/CSV.
- Link portal bisa dibuka di HP tanpa login.
- Landing page + pricing tampil; CTA daftar jalan.
- Tidak ada kebocoran lintas organisasi.

---

## 3. Sprint 2 — Money & Brief

Target: termin, pembayaran, kunci brief, dan change request berjalan.

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [x] | S2-01 | Payment terms CRUD | Termin nominal/persentase, due date, status; validasi total = kontrak | D-04 | M |
| [~] | S2-02 | Midtrans checkout invoice Ravlo | Invoice Pro/PPE bisa dibayar; redirect URL tampil | D-04 | M |
| [x] | S2-03 | Manual proof upload + verifikasi | Klien upload bukti; admin setujui/tolak; status berubah | D-09 | M |
| [x] | S2-04 | Webhook idempotent + amount check | Duplicate webhook tidak dobel; nominal beda ditolak | D-09 | S |
| [x] | S2-05 | Brief editor + versions | Simpan versi; riwayat bisa dilihat; hanya EO yang edit | D-08 | M |
| [x] | S2-06 | Kunci brief H-3 | Lock menyimpan `locked_at`, versi, audit; tidak bisa edit langsung | D-08 | M |
| [x] | S2-07 | Change request + dual approval | Klien/EO buat CR; dua pihak approve; status jelas | D-08 | M |
| [x] | S2-08 | CR fee + term + apply | EO set fee; termin baru; setelah PAID, brief addendum | D-08 | M |
| [x] | S2-09 | Kontrak PDF + klik setuju | Klien bisa lihat PDF dan setuju; timestamp/IP tersimpan | D-09 | S |
| [x] | S2-10 | Portal: termin, brief, CR, kontrak | Semua data tampil; tidak ada fee kru/profit | D-05 | M |
| [x] | S2-11 | WA share link manual | Tombol “Salin link WA” untuk portal dan rundown | D-06 | S |
| [x] | S2-12 | Billing page + pilihan paket (post-pilot) | EO bisa lihat paket, upgrade Pro, atau beli PPE | D-04 | M |
| [x] | S2-13 | Quota & feature gates (post-pilot) | Starter maks. 1 proyek aktif; Pro unlimited; white-label sesuai paket | D-04 | M |
| [x] | S2-14 | Invoice & kuitansi PDF (post-pilot) | PDF berisi nomor, nominal, status, dan branding | D-04 | S |
| [x] | S2-15 | Test Sprint 2 | Payment, CR, lock, idempotency, dual approval | — | M |
| [ ] | S2-16 | Deploy Sprint 2 | Sandbox Midtrans; manual proof; smoke test | — | S |

**Exit criteria Sprint 2:**

- Klien bisa membayar termin di sandbox.
- Brief bisa dikunci dan tidak bisa diedit langsung.
- CR tidak bisa diterapkan sebelum lunas.
- Duplicate webhook tidak menggandakan status.
- EO bisa memilih paket; kuota Starter/Pro berjalan.

---

## 4. Sprint 3 — Live Rundown

Target: Show Director bisa menggeser jadwal dan vendor menerima update.

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [~] | S3-01 | Rundown CRUD + reorder + roles | Item punya start/end, role tags, fixed anchor, order | D-07 | M |
| [x] | S3-02 | Shift algorithm + undo | Geser item setelahnya; berhenti di fixed anchor; undo 5 menit | D-07 | L |
| [x] | S3-03 | Project version + snapshot | Setiap shift menaikkan versi; snapshot tersimpan | D-07 | S |
| [x] | S3-04 | Rust SSE gateway spike | Timebox 4 hari; connect, auth, publish, heartbeat | D-07 | L |
| [ ] | S3-05 | SSE auth + Redis pub/sub | JWT 5 menit; channel per proyek; `Last-Event-ID` | D-07 | M |
| [ ] | S3-06 | Fallback Reverb (jika Rust gagal) | Fitur tetap jalan; kontrak SSE tidak berubah | D-07 | M |
| [x] | S3-07 | Show Director UI | Tombol besar +5/+15/+30, mulai/selesai, broadcast; satu tangan | D-02 | M |
| [~] | S3-08 | Vendor view + filter role | Server-side filter; vendor tidak bisa lihat sesi lain | D-05 | M |
| [x] | S3-09 | PWA + IndexedDB offline | Snapshot terakhir tampil offline; banner offline; resync | D-07 | M |
| [x] | S3-10 | Broadcast persisten | Banner bertahan setelah refresh; ada expiry | D-07 | S |
| [~] | S3-11 | Load test 100 koneksi | 5 shift beruntun; latensi <1 detik; tidak ada urutan kacau | D-07 | M |
| [x] | S3-12 | QR code rundown (post-pilot) | Generate/download QR untuk venue; mengarah ke rundown token | D-06 | S |
| [x] | S3-13 | Track rundown open (post-pilot) | Catat unique open per token untuk metrik pilot | D-10 | S |
| [~] | S3-14 | Test Sprint 3 | Shift, anchor, midnight, reconnect, filter, load | — | M |
| [ ] | S3-15 | Deploy Sprint 3 | Uji 2 HP + 1 laptop di staging | — | S |

**Exit criteria Sprint 3:**

- Show Director menggeser jadwal; vendor melihat update <1 detik.
- Fixed anchor tidak ikut bergeser.
- Vendor offline bisa melihat snapshot terakhir.
- Broadcast bertahan setelah refresh.
- QR rundown bisa dibuat dan open event tercatat.

---

## 5. Sprint 4 — Crew, Profit, WA Manual & Pilot

Target: operasional lengkap dan siap uji 5 EO.

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [x] | S4-01 | Crew members CRUD | Nama, telepon, role, fee default; per organisasi | D-05 | S |
| [x] | S4-02 | Assignment + double booking | Peringatan bentrok tanggal; tidak bisa assign ganda | D-05 | M |
| [x] | S4-03 | Crew check-in magic link | Link unik; tombol check-in; timestamp tersimpan | D-05 | S |
| [~] | S4-04 | Profit summary | Kas masuk vs profit proyek; fee kru, transport, expense, gateway fee | D-10 | M |
| [x] | S4-05 | WA provider interface + outbox (post-pilot) | Tabel outbox; idempotency key; status PENDING/SENT/FAILED | D-10 | M |
| [x] | S4-06 | WA templates + scheduler (post-pilot) | H-7/H-1 reminder, kuitansi, link rundown; retry 3x | D-10 | M |
| [x] | S4-07 | Admin/support tools | Audit log viewer; verifikasi manual; impersonation tidak perlu | D-09 | M |
| [x] | S4-08 | Pilot onboarding kit | Checklist EO, data seed, panduan vendor, kontak support | D-10 | S |
| [ ] | S4-09 | Pilot 5 EO / 10 acara | Semua acara tercatat; feedback dikumpulkan | D-10 | L |
| [ ] | S4-10 | Metrik & review | Metrik D-10 diukur; keputusan lanjut/pivot | D-10 | S |
| [x] | S4-11 | Expense CRUD | Kategori, vendor, nominal, catatan; masuk profit | D-10 | S |
| [~] | S4-12 | Project completion & final profit | Status COMPLETED; portal read-only; profit final | D-10 | S |
| [x] | S4-13 | Test Sprint 4 | Crew, profit, WA idempotency, scheduler | — | M |
| [ ] | S4-14 | Deploy Sprint 4 | Production checklist lulus | — | S |

**Exit criteria Sprint 4:**

- 5 EO memakai Ravlo di acara nyata.
- 80% vendor membuka rundown.
- Profit dan kas masuk akurat, termasuk expense.
- Proyek bisa ditutup dengan profit final.
- WA manual share berjalan untuk semua acara pilot.
- Keputusan pasca-pilot tercatat.

---

## 6. Cross-Cutting Workstreams

| Done | ID | Task | Acceptance Criteria | Ref | Est |
|---|---|---|---|---|---|
| [~] | X-01 | Threat model & security review | Token, PIN, file, tenant, webhook, rate limit terdokumentasi | D-09 | M |
| [ ] | X-02 | Observability | Structured log, Sentry, uptime, alert weekend | E-06 | S |
| [~] | X-03 | Performance review | Index kritis; N+1 dicek; query <300ms | P-02 | S |
| [~] | X-04 | Accessibility & responsive | 360px; kontras; tombol satu tangan | D-02 | S |
| [ ] | X-05 | API documentation | Endpoint, payload, error code terdokumentasi | — | M |
| [~] | X-06 | Legal documents | ToS, privacy, design partner agreement, refund | D-09 | M |
| [ ] | X-07 | Backup & restore test | Restore berhasil dari backup harian | E-08 | S |
| [x] | X-08 | Data export & retention | EO bisa export; retensi 12 bulan | D-09 | S |
| [x] | X-09 | Runbook support | Skenario acara, eskalasi, kontak, status page | D-10 | S |
| [x] | X-10 | Code quality gate | Lint, test, typecheck, review checklist | — | S |
| [x] | X-11 | Product analytics (post-pilot) | PostHog/Umami; event: signup, project, rundown open, payment | D-10 | S |

---

## 7. Open Decisions Register

Ini daftar keputusan yang **harus** dijawab. `SETUJU` berarti default sudah
dipilih dan tinggal dikonfirmasi; `TUNDA` berarti wajib diputuskan sebelum
deadline.

| ID | Pertanyaan | Deadline | Default | Status |
|---|---|---|---|---|
| O-01 | Kota pilot: Jakarta atau domisili? | Phase 0 | Jakarta | `SETUJU` |
| O-02 | Template: Official, XCO, atau AhmedAfni? | Phase 0 | Official React Starter | `SETUJU` |
| O-03 | Runtime: Laravel 12/PHP 8.2 atau upgrade 8.4? | Phase 0 | Laravel 12 dulu | `SETUJU` |
| O-04 | Domain `ravlo.id` tersedia? | Phase 0 | Cek; fallback `ravlo.app` | `TUNDA` |
| O-05 | Badan hukum: PT atau CV? | Sebelum invoice pertama | PT | `TUNDA` |
| O-06 | WA provider: Fonnte atau Wablas? | Post-pilot | Fonnte | `SETUJU` |
| O-07 | Midtrans production KYC | Minggu 1 | Ajukan sekarang | `TUNDA` |
| O-08 | Siapa on-call weekend? | Sebelum pilot | Founder | `TUNDA` |
| O-09 | Isi design partner agreement? | Sebelum pilot | Template 1 halaman | `TUNDA` |
| O-10 | Retensi data berapa lama? | Sebelum pilot | 12 bulan | `SETUJU` |
| O-11 | Template acara saat launch? | Sprint 1 | Wedding saja | `SETUJU` |
| O-12 | Kolom import Excel? | Sprint 1 | `order, session, start, end, roles, notes` | `SETUJU` |
| O-13 | Siapa menanggung fee gateway klien? | Sprint 2 | EO | `SETUJU` |
| O-14 | Deadline bayar CR? | Sprint 2 | H-1 23:59 WIB | `SETUJU` |
| O-15 | Jam lock brief? | Sprint 2 | H-3 23:59 WIB | `SETUJU` |
| O-16 | Perilaku shift di fixed anchor? | Sprint 3 | Berhenti sebelum anchor | `SETUJU` |
| O-17 | Realtime: Rust atau Reverb? | Sprint 3 | Rust SSE; Reverb fallback | `SETUJU` |
| O-18 | Profit memasukkan gateway fee? | Sprint 4 | Ya, sebagai biaya | `SETUJU` |
| O-19 | Isi template WA? | Post-pilot | 5 template awal | `SETUJU` |
| O-20 | White-label: logo saja atau domain? | Post-pilot | Logo saja | `SETUJU` |
| O-21 | Xendit XenPlatform kapan? | Post-pilot | Setelah 10 acara | `SETUJU` |
| O-22 | Ambang sukses pilot? | Sebelum pilot | D-10 | `SETUJU` |
| O-23 | Harga setelah pilot? | Setelah pilot | Tetap | `SETUJU` |
| O-24 | Multi Show Director: izinkan? | Sprint 3 | Ya; row lock + 409 | `SETUJU` |
| O-25 | Soft delete & pemulihan proyek? | Phase 0 | Soft delete + retensi | `SETUJU` |
| O-26 | Email transaksional: Resend/Postmark/SES? | Phase 0 | Resend, fallback Postmark | `SETUJU` |
| O-27 | Product analytics: PostHog atau Umami? | Post-pilot | PostHog Cloud | `SETUJU` |
| O-28 | PDF generation: DomPDF atau Browsershot? | Post-pilot | DomPDF untuk invoice/kontrak sederhana | `SETUJU` |

**Aturan:** keputusan `TUNDA` tidak boleh menghambat Sprint 1 kecuali
deadline-nya di Phase 0. Jika deadline lewat, pakai default dan catat di
progress log.

**Sisa yang benar-benar terbuka:** O-04 (domain), O-05 (badan hukum), O-07
(KYC Midtrans), O-08 (on-call weekend), O-09 (design partner agreement).
Semuanya sudah punya default; yang tersisa hanya verifikasi eksternal/legal.

---

## 8. Builder FAQ — Jawaban untuk Pertanyaan Saat Coding

### Q1. Klien belum bayar change request, apakah perubahan tetap dipakai?
Tidak. Brief lama tetap dipakai. CR berstatus `EXPIRED` atau tetap `APPROVED`
belum `PAID`; addendum hanya diterapkan setelah pembayaran.

### Q2. Vendor menutup halaman, apakah tetap dapat update?
Tidak. Live update hanya saat halaman terbuka. EO bisa mengirim WA broadcast
berisi link rundown terbaru.

### Q3. Shift molor melewati sesi fixed anchor, bagaimana?
Shift berhenti sebelum fixed anchor. Sesi setelah anchor tidak ikut bergeser.
Show Director harus menggeser manual jika perlu.

### Q4. Shift melewati tengah malam, tanggalnya bagaimana?
Timestamp tetap disimpan dengan tanggal berikutnya. UI menampilkan penanda
`(+1 hari)`.

### Q5. Apakah vendor bisa melihat semua sesi?
Tidak. Filter role dilakukan di server. Vendor hanya menerima sesi dengan
`target_roles` yang cocok.

### Q6. Apakah klien bisa melihat profit atau fee kru?
Tidak. Portal hanya menampilkan kontrak, termin, brief, CR, dan rundown
read-only jika diaktifkan.

### Q7. Apakah klien bisa edit brief setelah lock?
Tidak. Setelah `LOCKED`, perubahan hanya lewat change request.

### Q8. Apakah double booking kru lintas organisasi terdeteksi?
Tidak di MVP. Deteksi hanya dalam satu organisasi. Ini batasan yang harus
ditulis di UI.

### Q9. Siapa menanggung biaya gateway?
Pembayaran klien ke EO: EO. Langganan Ravlo: Ravlo. Tampilkan biaya gateway
di kalkulator profit.

### Q10. Webhook Midtrans datang dua kali, bagaimana?
Idempotent. `webhook_events` unik per `gateway + event_id`; transaksi yang sudah
`PAID` tidak memicu event/receipt lagi.

### Q11. Nominal webhook berbeda dengan transaksi?
Ditolak. Event ditandai `FAILED`, transaksi tidak diubah, dan alert dikirim.

### Q12. Token portal kedaluwarsa?
Halaman menampilkan “Link kedaluwarsa”. EO bisa merotasi token dari dashboard.

### Q13. User punya dua organisasi, bagaimana?
Ada membership. User memilih organisasi aktif; semua query mengikuti
`organization_id` aktif.

### Q14. Tanggal acara berubah, apa yang terjadi?
EO membuka lock brief dengan alasan (audit log), lalu memperbarui tanggal.
Rundown dan termin perlu disesuaikan manual; sistem memberi peringatan.

### Q15. WA provider gagal mengirim?
Job retry 3×. Jika tetap gagal, status `FAILED`, admin mendapat alert, dan UI
menyediakan tombol “Salin link WA” sebagai fallback.

### Q16. Internet di venue mati total?
Vendor tetap melihat snapshot terakhir. Show Director tidak bisa menggeser
jadwal sampai koneksi pulih. Fallback: WA broadcast + rundown cetak.

### Q17. Ada dua Show Director menggeser bersamaan?
Keduanya bisa, tetapi update memakai row lock dan `version`. Request yang
memakai versi lama ditolak `409`, lalu client memuat snapshot terbaru.

### Q18. Klien membayar dua kali?
Transaksi kedua tetap tercatat. Sistem menandai duplikat; refund dilakukan
manual oleh EO/admin. Jangan menghapus riwayat pembayaran.

### Q19. Acara selesai, apa yang berubah?
Status proyek `COMPLETED`. Portal menjadi read-only. Profit dihitung final.
Tidak ada shift lagi kecuali proyek dibuka kembali oleh owner.

### Q20. Proyek dihapus, data hilang?
Gunakan soft delete. Data tetap ada sesuai retensi; owner bisa restore.
Hard delete hanya lewat proses administrasi.

### Q21. Apakah vendor bisa mengakses pembayaran?
Tidak. `rundown_token` hanya untuk rundown. Endpoint pembayaran membutuhkan
`client_token` atau JWT admin.

### Q22. Klien belum bayar DP, apakah acara diblokir?
Tidak otomatis. Sistem mengirim reminder; keputusan menunda acara ada di EO.
Jangan memblokir operasional tanpa persetujuan manusia.

### Q23. CR diajukan H-1, masih bisa?
Bisa sampai deadline O-14. Setelah itu CR `EXPIRED`; brief lama dipakai.

### Q24. Siapa yang boleh mengunci brief?
Owner/admin EO dan klien (via portal). Keduanya melihat timestamp dan versi
yang sama. Jika sudah terkunci, aksi berikutnya idempotent.

### Q25. Apakah data bisa diekspor?
Ya. Owner bisa export proyek, termin, kru, dan rundown dalam CSV/PDF.
Retensi mengikuti O-10.

---

## 9. Definition of Ready

Task boleh masuk sprint jika sudah punya:

- [ ] Tujuan dan acceptance criteria.
- [ ] Endpoint/komponen yang disentuh.
- [ ] Aturan permission.
- [ ] Edge case utama.
- [ ] Test case minimal.
- [ ] Wireframe (jika menyentuh UI).
- [ ] Keputusan terkait sudah `SETUJU` atau memakai default.

## 10. Definition of Done

- [ ] Test unit/feature lulus.
- [ ] Tidak ada query lintas tenant tanpa scope.
- [ ] Error message bahasa Indonesia.
- [ ] Tidak ada data sensitif di log.
- [ ] UI dicek di 360px.
- [ ] Dokumentasi endpoint diperbarui.
- [ ] Deploy staging sukses.
- [ ] Tidak ada regresi pada test sprint sebelumnya.

---

## 11. Pilot Plan & Metrics

### 11.1 Target

- 5 EO/WO wedding di Jakarta.
- Minimal 2 acara per EO.
- Total 10 acara.
- 1 admin Ravlo mendampingi Hari-H.

### 11.2 Metrik

| Metrik | Target | Cara Ukur |
|---|---|---|
| EO aktif | 5 | Manual |
| Acara | 10 | Database |
| Vendor buka rundown | ≥80% | Unique token open |
| Shift <1 detik | ≥95% | Log SSE |
| Acara pakai CR | ≥50% | Database |
| Termin tepat waktu/H+3 | ≥80% | Payment status |
| EO mau bayar | 3 | Wawancara |
| EO benar-benar bayar | ≥1 | Invoice |
| NPS operator | ≥40 | Survei |

### 11.3 Onboarding

1. Kickoff 30 menit via Zoom/WA.
2. Import 1 acara nyata.
3. Latihan Show Director 15 menit.
4. Kirim link ke vendor H-1.
5. Pendampingan Hari-H.
6. Debrief H+1.

### 11.4 Kill Criteria

Jika setelah 10 acara:

- vendor open rate <50%, dan
- tidak ada EO yang mau membayar,

maka jangan tambah fitur. Wawancara ulang, lalu pertimbangkan pivot ke
corporate EO atau alat rundown murni.

---

## 12. Risks & Blockers

| Risiko | Dampak | Mitigasi | Trigger |
|---|---|---|---|
| PHP 8.2 tidak cocok Laravel 13 | Setup terhambat | Pakai Laravel 12 dulu | Phase 0 |
| Midtrans KYC lama | Tidak bisa terima pembayaran | Ajukan minggu 1; manual transfer | Phase 0 |
| WA provider diblokir | Reminder gagal | Interface provider; fallback Meta | Sprint 4 |
| Rust gateway melebihi timebox | Sprint 3 mundur | Fallback Reverb | Sprint 3 |
| Import Excel buruk | EO tidak mau pindah | Preview + validasi + done-for-you | Sprint 1 |
| Tenant leak | Kepercayaan hancur | Test isolasi wajib | Sprint 1 |
| On-call tidak siap | Acara kacau | Runbook + jadwal on-call | Sebelum pilot |
| Legal belum siap | Tidak bisa menagih | PT/CV + ToS sebelum invoice | Sebelum invoice |

---

## 13. Progress Log

| Tanggal | Sprint | Selesai | Catatan |
|---|---|---|---|
| 5 Des 2026 | Plan | Decision register + technical design + payment module | Siap scaffold |
| 5 Des 2026 | Phase 0 | Scaffold Laravel 12 + React Starter v1.0.1, integrasi payment, migrasi, build | 31 test lulus; domain belum resolve; Postgres/Redis belum aktif |
| 5 Des 2026 | Sprint 1 | Organisasi, membership, project CRUD, magic link, PIN, portal shell, landing page | 41 test lulus; upload & import belum |
| 5 Des 2026 | Sprint 1 | Upload kontrak/moodboard, import CSV, copy rundown, halaman rundown | 50 test lulus |
| 5 Des 2026 | Sprint 1 | Google login, undangan anggota, crew, check-in | 61 test lulus |
| 5 Des 2026 | Sprint 2 | Termin, brief lock, change request, kontrak, portal | 66 test lulus |
| 5 Des 2026 | Sprint 3 | Shift, broadcast, kontrol Show Director, polling vendor | 71 test lulus |
| 5 Des 2026 | Sprint 4 | Crew, profit, expense, project completion | 71 test lulus |
| 5 Des 2026 | PR | [PR #1](https://github.com/KiralNevan/ventra/pull/1) | Phase 0 + fondasi Sprint 1 |
| 5 Des 2026 | PR | [PR #2](https://github.com/KiralNevan/ventra/pull/2) | Files + rundown CSV |
| 5 Des 2026 | Dashboard | Control Room redesign + richer demo seed | 85 test; Lighthouse 1.0/1.0/1.0 |
| 5 Des 2026 | Trust | Audit log, email verification, 2FA TOTP + recovery codes | 44 test baru di fase post-pilot |
| 5 Des 2026 | Billing | Paket, kuota, invoice PDF, aktivasi Pro/PPE | Manual + Midtrans gate |
| 5 Des 2026 | Comms | WA outbox, template, retry, H-7/H-1/H-3 scheduler | Driver log/Fonnte/Wablas |
| 5 Des 2026 | Realtime | Rust SSE gateway + Redis pub/sub + polling fallback | `cargo test` lulus; runtime SSE diuji |
| 5 Des 2026 | Ops | QR rundown, open tracking, analytics, export, retensi, PWA/IndexedDB | CI workflow ditambahkan |
| 5 Des 2026 | Realtime | 100 koneksi SSE, snapshot 100/100 dalam 33ms | Uji beban gateway dev-mode |
| 5 Des 2026 | Rundown | Manual CRUD, reorder, undo shift, editor di halaman proyek | 127 test total |
| 8 Des 2026 | Import | Import rundown XLSX + CSV, termasuk konversi waktu Excel | 139 test; lulus PostgreSQL |
| 8 Des 2026 | Legal & i18n | Halaman Syarat/Privasi, consent register + WhatsApp, lokalisasi validasi/auth | 138 test; lulus PostgreSQL |
| 8 Des 2026 | Branding | White-label logo Pro di workspace, portal klien, dan rundown | 142 test; gate paket Pro |
| 8 Des 2026 | CI | Workflow aktif: quality, tests PostgreSQL/Redis, Rust gateway | 147 test |

---

## 14. Document Map

| Dokumen | Fungsi |
|---|---|
| `todo.md` | Backlog eksekusi (dokumen ini) |
| `docs/00_keputusan_produk.md` | Keputusan produk final |
| `docs/01_business_model_canvas.md` | BMC & proyeksi |
| `docs/03_arsitektur_database_api.md` | Database & API awal |
| `docs/05_roadmap_sprint_qa.md` | Historical; bukan acuan |
| `docs/06_payment_architecture.md` | Desain pembayaran |
| `docs/07_technical_design.md` | Desain teknis final |
| `docs/prd_teknis_ravlo.md` | Requirement produk |
| `docs/payments-module.md` | Modul payment Laravel |

---

## 15. Post-Pilot Backlog

Task yang sengaja ditunda sampai setelah 5 EO / 10 acara:

- [x] Billing page + pilihan paket (S2-12)
- [x] Quota & feature gates otomatis (S2-13)
- [x] Invoice & kuitansi PDF (S2-14)
- [x] QR code rundown (S3-12)
- [x] Tracking open rundown (S3-13)
- [x] WA outbox + scheduler (S4-05, S4-06)
- [x] Product analytics internal (X-11)
- [ ] OpenAPI/Scramble (P0-12)
- [ ] Xendit XenPlatform + split payout
- [x] White-label logo organisasi (domain kustom menyusul)
- [ ] GPS check-in
- [ ] E-signature
- [ ] Vendor account/directory
- [ ] Event financing
- [ ] Multi-bahasa/multi-timezone
- [ ] Auto-recurring kartu

---

## 16. Next Action

Mulai dari Phase 0:

- [ ] P0-01 cek domain.
- [ ] P0-02 scaffold Laravel 12 + React starter.
- [ ] P0-03 setup PostgreSQL/Redis.
- [ ] P0-04 pasang modul payment.
- [ ] P0-05 CI.

Setelah Phase 0 selesai, baru Sprint 1 dimulai.
