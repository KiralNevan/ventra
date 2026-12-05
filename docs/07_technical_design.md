# 07 — Technical Design MVP Ventra

**Produk:** Ventra — Event & Crew Operating System
**Versi:** 1.0
**Tanggal:** 5 Desember 2026
**Status:** FINAL v1.0 — baseline implementasi. Backlog eksekusi ada di `../todo.md`.
**Stack:** Laravel 12/13 + React/Inertia + PostgreSQL + Redis + Rust SSE gateway + PWA

---

## 1. Prinsip Teknis

1. **Monolith dulu.** Satu aplikasi Laravel untuk semua domain; Rust hanya
   gateway realtime. Jangan pecah ke microservices sebelum perlu.
2. **Satu database, multi-tenant via `organization_id`.** Tidak ada
   database-per-tenant.
3. **Server authoritative.** Semua keputusan jadwal, pembayaran, dan approval
   divalidasi di server.
4. **Idempotent by default.** Webhook, job WA, dan shift rundown harus aman
   jika dipanggil dua kali.
5. **Offline read-only untuk vendor.** Show Director butuh koneksi untuk
   mengubah jadwal.
6. **Ventra tidak menampung dana klien.** Pembayaran klien ke EO langsung ke
   rekening/sub-account EO.
7. **Semua akses publik lewat token.** Tidak ada endpoint publik tanpa scope
   yang jelas.

---

## 2. Struktur Aplikasi

Gunakan modular monolith dengan folder per domain:

```
app/
├── Modules/
│   ├── Auth/
│   ├── Organizations/
│   ├── Projects/
│   ├── Portal/
│   ├── Billing/
│   ├── Rundown/
│   ├── Crew/
│   └── Notifications/
├── Payments/                 # modul payment yang sudah dibuat
├── Http/
│   ├── Controllers/Api/
│   ├── Middleware/
│   └── Requests/
├── Models/                   # hanya model lintas domain
├── Policies/
└── Support/                  # helper, value object, enum bersama
```

Setiap module berisi:

```
Modules/Rundown/
├── Models/
├── Actions/                  # satu action = satu use case
├── Http/
│   ├── Controllers/
│   └── Requests/
├── Policies/
├── Events/
├── Jobs/
└── Tests/
```

Aturan:

- Controller tipis; validasi di FormRequest; logika di Action.
- Jangan query lintas module langsung dari controller.
- Event domain untuk efek samping: `PaymentSucceeded`, `RundownShifted`,
  `ChangeRequestApproved`.
- Job queue untuk hal yang tidak harus selesai dalam request: WA, PDF,
  notifikasi.

---

## 3. Multi-Tenant & Auth

### 3.1 Tabel

| Tabel | Fungsi |
|---|---|
| `organizations` | EO/WO |
| `memberships` | user ↔ organization + role |
| `users` | login admin/owner/show director |
| `magic_links` | token klien/vendor/kru (opsional; bisa kolom di project) |

`users` tidak lagi menyimpan `organization_id` langsung. User bisa punya
beberapa membership.

### 3.2 Role

| Role | Akses |
|---|---|
| `owner` | Semua, termasuk billing |
| `admin` | Operasional, proyek, kru, termin; tanpa ubah billing |
| `show_director` | Rundown saat Hari-H; tanpa billing/profit |
| client/vendor/crew | Bukan user; akses lewat magic link |

### 3.3 Tenant Isolation

- Trait `BelongsToOrganization`:
  - global scope `where organization_id = current_organization_id`;
  - auto-fill `organization_id` saat create.
- `CurrentOrganization` singleton di-resolve oleh middleware dari session.
- Untuk route publik (portal/rundown), scope berasal dari token, bukan session.
- Semua policy wajib mengecek `organization_id`.
- Test wajib: user org A tidak bisa membaca/menulis data org B.

### 3.4 Magic Link

| Token | Akses | Masa berlaku | Catatan |
|---|---|---|---|
| `client_token` | Client portal | sampai event + 30 hari | bisa diproteksi PIN |
| `rundown_token` | Live rundown vendor | sampai event + 1 hari | read-only |
| `checkin_token` | Check-in kru | sampai event + 1 hari | satu kru |

Aturan:

- Token 128-bit random, disimpan **hash** di database; URL berisi plaintext.
- Token bisa dirotasi oleh admin.
- `rundown_token` tidak boleh mengakses kontrak, termin, atau profit.
- PIN 4 digit di-hash Argon2; rate limit 5 percobaan / 15 menit per token+IP.
- Semua respons portal memakai `Cache-Control: no-store`.

### 3.5 Show Director

Show Director adalah user dengan role `show_director`. Login email/password
atau Google. Tidak memakai magic link di MVP.

### 3.6 Google Login

Gunakan Laravel Socialite. Simpan `provider`, `provider_id`, dan `avatar_url`
di `users` atau tabel `social_accounts`.

---

## 4. Data Model Tambahan

Selain tabel di `03_arsitektur_database_api.md` dan modul payment:

| Tabel | Fungsi |
|---|---|
| `organizations` | Ganti `users.organization_id` |
| `memberships` | user_id, organization_id, role |
| `brief_versions` | Riwayat brief; versi terkunci tidak boleh berubah |
| `change_request_approvals` | Jejak approval klien/EO |
| `rundown_broadcasts` | Banner darurat yang persisten |
| `notification_messages` | Outbox WA |
| `files` | Polymorphic: moodboard, kontrak, bukti transfer |
| `audit_logs` | Aksi sensitif: lock, CR, shift, refund |

Perubahan pada tabel yang sudah ada:

- `event_projects`: tambah `version` (integer), `timezone`, `locked_at`.
- `brief_documents`: tambah `status` (`DRAFT`, `REVIEW`, `LOCKED`), `version`.
- `change_requests`: tambah `client_approved_at`, `eo_approved_at`,
  `payment_term_id`, `applied_at`.
- `rundown_items`: tambah `fixed_anchor` boolean, `updated_at`.
- `payment_terms`: tambah `proof_file_id`, `verified_by`, `verified_at`.

---

## 5. Fitur 1 — Client Portal, Brief, & Change Request

### 5.1 Alur Portal

1. Admin membuat proyek, termin, brief, dan rundown.
2. Sistem membuat `client_token` dan `rundown_token`.
3. Admin mengirim link portal via WA.
4. Klien membuka portal; jika PIN aktif, masukkan PIN.
5. Klien melihat:
   - ringkasan kontrak dan tombol **Setuju** (PDF + timestamp/IP),
   - termin dan status bayar,
   - brief,
   - change request,
   - tombol bayar/upload bukti.
6. Klien tidak melihat fee kru, harga vendor, atau profit EO.

### 5.2 State Brief

```
DRAFT → REVIEW → LOCKED
```

- `DRAFT`: EO menyusun.
- `REVIEW`: klien boleh melihat dan mengajukan perubahan.
- `LOCKED`: brief final; perubahan hanya lewat change request.
- Unlock hanya oleh owner/admin, wajib alasan, tercatat di audit log.

### 5.3 State Change Request

```
DRAFT
  → PENDING_CLIENT
  → PENDING_EO
  → APPROVED
  → PAID
  → APPLIED
```

Cabang: `REJECTED`, `EXPIRED`.

Aturan:

- Pembuat CR otomatis dianggap menyetujui.
- Pihak lain harus menyetujui.
- EO menetapkan `extra_fee` sebelum client approval.
- CR yang belum dibayar tidak mengubah brief.
- Setelah lunas, CR menjadi addendum; `brief.version++`.
- Jika semua termin sudah lunas, buat termin baru untuk CR.

### 5.4 Endpoint

| Method | Endpoint | Auth | Fungsi |
|---|---|---|---|
| `GET` | `/api/v1/portal/{token}` | Token | Ringkasan proyek |
| `POST` | `/api/v1/portal/{token}/unlock` | Token + PIN | Buka portal |
| `POST` | `/api/v1/portal/{token}/contract/accept` | Token | Setujui kontrak |
| `POST` | `/api/v1/portal/{token}/brief/lock` | Token | Kunci brief |
| `POST` | `/api/v1/portal/{token}/change-requests` | Token | Ajukan CR |
| `POST` | `/api/v1/portal/{token}/change-requests/{id}/approve` | Token | Setujui CR |
| `POST` | `/api/v1/portal/{token}/terms/{id}/proof` | Token | Upload bukti transfer |
| `POST` | `/api/v1/portal/{token}/terms/{id}/checkout` | Token | Buat QRIS/VA |

### 5.5 Edge Case

- Klien membuka link setelah acara: tetap bisa lihat, tapi tombol bayar
  mengikuti status termin.
- PIN salah 5 kali: lock 15 menit.
- Brief dikunci dua kali: idempotent, tidak menaikkan versi.
- CR disetujui tapi tidak dibayar sampai H-1: status `EXPIRED`, brief lama tetap
  dipakai.
- Upload bukti ganda: simpan file terbaru, audit yang lama.

---

## 6. Fitur 2 — Live Dynamic Rundown

### 6.1 Aktor

| Aktor | Aksi |
|---|---|
| Show Director | Mulai/selesai sesi, shift, broadcast |
| Vendor | Lihat rundown sesuai role |
| Kru | Lihat penugasan + check-in |
| Klien | Lihat rundown read-only (opsional) |

### 6.2 Shift Algorithm

Endpoint:

```
PATCH /api/v1/projects/{project}/rundown/shift
{
  "from_item_id": "uuid",
  "shift_minutes": 15,
  "reason": "Akad molor"
}
```

Aturan:

1. Buka transaksi; lock baris proyek (`SELECT ... FOR UPDATE`).
2. Pastikan item milik proyek.
3. Tolak jika item `fixed_anchor = true` (kecuali ada flag `force` khusus owner).
4. Cari `next_fixed_anchor` setelah item.
5. Geser semua item dengan `order_index >= from_item` sebesar N menit,
   **berhenti sebelum `next_fixed_anchor`**.
6. Item setelah fixed anchor tidak ikut bergeser.
7. Naikkan `project.version`.
8. Simpan audit log: siapa, kapan, dari item, N menit, alasan.
9. Commit.
10. Publish Redis `rundown:{project_id}` + snapshot version baru.

Contoh:

```
09:00 Akad (fixed)  ─┐
09:30 Foto          ─┼─ shift +15 → 09:45
10:00 Makan         ─┘
10:30 Hiburan       ── tidak ikut, karena setelah fixed anchor
```

Undo:

- Simpan snapshot sebelumnya di Redis `rundown:{project_id}:undo` TTL 5 menit.
- `POST /rundown/undo` hanya berlaku jika `project.version` belum berubah.

### 6.3 SSE Contract

Endpoint:

```
GET /api/v1/rt/projects/{project}/rundown?token={rundown_token}
```

Auth:

- Laravel menandatangani JWT pendek (5 menit) berisi `project_id`, `role`, `exp`.
- Rust gateway memverifikasi JWT dengan shared secret.
- Token `rundown_token` hanya boleh subscribe ke project yang sama.

Event:

```
id: 42
event: rundown_updated
data: {
  "version": 42,
  "project_id": "...",
  "shift_minutes": 15,
  "updated_by": "Show Director",
  "updated_at": "2026-12-05T10:15:00+07:00",
  "items": [ ... ]
}
```

Heartbeat:

```
: ping
```

Aturan:

- `id` = `project.version`.
- Reconnect memakai `Last-Event-ID`.
- Jika versi client tertinggal jauh, client fetch snapshot dulu.
- Event `broadcast` mengirim banner darurat.
- Event `session_status` mengirim perubahan `PENDING/IN_PROGRESS/DONE`.

### 6.4 Offline / PWA

- Cache key: `rundown:{project_id}` di IndexedDB.
- Simpan `{ version, items, current_broadcast, cached_at }`.
- Saat load: render cache dulu, lalu fetch snapshot.
- Saat offline: tampilkan banner “Mode Offline — jadwal terakhir”.
- Saat reconnect: bandingkan versi; jika beda, fetch snapshot.
- Service Worker: cache app shell + snapshot terakhir; jangan cache API
  pembayaran.

### 6.5 Broadcast

Tabel `rundown_broadcasts`:

- `project_id`, `message`, `severity`, `created_by`, `expires_at`.
- `POST /rundown/broadcast` menyimpan + publish SSE.
- Snapshot menyertakan broadcast aktif.
- Banner hilang saat `expires_at` lewat atau Show Director menghapus.

### 6.6 Endpoint

| Method | Endpoint | Auth | Fungsi |
|---|---|---|---|
| `GET` | `/api/v1/projects/{id}/rundown` | JWT | Snapshot |
| `PATCH` | `/api/v1/projects/{id}/rundown/shift` | JWT SD/Admin | Shift |
| `POST` | `/api/v1/projects/{id}/rundown/undo` | JWT SD/Admin | Undo |
| `POST` | `/api/v1/projects/{id}/rundown/broadcast` | JWT SD/Admin | Broadcast |
| `PATCH` | `/api/v1/rundown-items/{id}/status` | JWT SD/Admin | Mulai/selesai |
| `GET` | `/api/v1/rt/projects/{id}/rundown` | Token/JWT | SSE |

---

## 7. Fitur 3 — Crew & Profit

### 7.1 Crew Assignment

- `crew_members` milik organisasi.
- `crew_assignments` menghubungkan crew ke proyek + fee + transport.
- Validasi bentrok saat assign:

```sql
SELECT 1
FROM crew_assignments ca
JOIN event_projects p ON p.id = ca.project_id
WHERE ca.crew_member_id = ?
  AND p.event_date = ?
  AND p.status IN ('DRAFT', 'ACTIVE')
  AND ca.id <> ?
```

- Batasan MVP: bentrok hanya dideteksi dalam satu organisasi.
- Check-in: magic link `checkin_token` + tombol; simpan `checked_in_at`.
  GPS ditunda.
- Fee dibayar di luar Ventra; Ventra hanya mencatat status.

### 7.2 Profit

```
project_revenue = contract_value
                + SUM(change_request.extra_fee WHERE status = APPLIED)

project_cost    = SUM(crew_assignment.agreed_fee + transport)
                + SUM(expense_item.amount)
                + SUM(gateway_fee)

project_profit  = project_revenue - project_cost
cash_in         = SUM(payment_transaction.amount WHERE status = PAID)
```

Tampilkan dua angka:

- **Kas masuk** — uang yang sudah diterima.
- **Profit proyek** — potensi margin berdasarkan kontrak + CR − biaya.

Jangan mencampur keduanya. Jangan masukkan PPN sebelum Ventra PKP.

---

## 8. Fitur 4 — WhatsApp Notification

> **Pilot:** WA otomatis belum aktif. Pilot memakai tombol “Salin link WA”.
> Outbox + scheduler diimplementasikan post-pilot.

### 8.1 Outbox

Tabel `notification_messages`:

| Kolom | Fungsi |
|---|---|
| `id` | UUID |
| `organization_id` | Tenant |
| `project_id` | Nullable |
| `recipient_phone` | Nomor tujuan |
| `template` | Nama template |
| `payload` | JSONB |
| `status` | `PENDING`, `SENT`, `FAILED` |
| `attempts` | Jumlah percobaan |
| `scheduled_at` | Jadwal kirim |
| `sent_at` | Waktu terkirim |
| `provider_message_id` | ID provider |
| `idempotency_key` | Unik, mis. `term:{id}:h7` |
| `error_message` | Error terakhir |

### 8.2 Job

`SendWhatsAppMessage`:

- `tries = 3`, backoff 1 menit, 5 menit, 15 menit.
- Jika sukses: status `SENT`.
- Jika gagal: status `FAILED`, alert ke admin.
- Provider di balik interface `WhatsAppGateway`.

### 8.3 Template MVP

| Template | Trigger |
|---|---|
| `payment_reminder_h7` | Termin `UNPAID`, H-7 |
| `payment_reminder_h1` | Termin `UNPAID`, H-1 |
| `payment_receipt` | Transaksi `PAID` |
| `rundown_link` | Admin mengirim link |
| `change_request_approval` | CR diajukan/disetujui |

### 8.4 Scheduler

- Harian 09:00 WIB: cek termin H-7/H-1, enqueue.
- Setelah pembayaran `PAID`: enqueue kuitansi.
- Job memakai `idempotency_key` agar tidak dobel.

### 8.5 Provider

- Pilot: Fonnte/Wablas di balik interface.
- Scale: Meta Cloud API.
- Jangan simpan kredensial provider di database; pakai `.env`/secret manager.

---

## 9. Ringkasan API

| Area | Endpoint Utama |
|---|---|
| Auth | `POST /api/v1/auth/login`, `GET /api/v1/auth/google/redirect` |
| Organisasi | `GET/PATCH /api/v1/organization`, `GET/POST /api/v1/members` |
| Proyek | `GET/POST /api/v1/projects`, `GET/PATCH /api/v1/projects/{id}` |
| Portal | `GET /api/v1/portal/{token}`, `POST /api/v1/portal/{token}/unlock` |
| Brief/CR | `POST /api/v1/portal/{token}/brief/lock`, `POST /api/v1/portal/{token}/change-requests` |
| Termin | `POST /api/v1/portal/{token}/terms/{id}/checkout`, `POST .../proof` |
| Rundown | `GET /api/v1/projects/{id}/rundown`, `PATCH .../shift`, `POST .../broadcast` |
| SSE | `GET /api/v1/rt/projects/{id}/rundown` |
| Kru | `GET/POST /api/v1/crew`, `POST /api/v1/assignments/{token}/check-in` |
| Profit | `GET /api/v1/projects/{id}/profit-summary` |
| Payment | `POST /api/v1/webhooks/midtrans` |

Semua endpoint admin memakai JWT + policy. Endpoint portal memakai token scope.
Semua error memakai format:

```json
{
  "message": "Pesan ramah pengguna",
  "code": "BRIEF_ALREADY_LOCKED",
  "errors": {}
}
```

---

## 10. Testing Strategy

### 10.1 Unit

- Shift algorithm: fixed anchor, lintas tengah malam, undo.
- Profit calculator: kas vs profit, CR, gateway fee.
- State machine brief/CR.
- Token scope & expiry.

### 10.2 Feature / Integration

- Tenant isolation: user org A tidak bisa akses org B.
- `rundown_token` tidak bisa baca termin/profit.
- PIN rate limit.
- Webhook Midtrans idempotent.
- CR dual approval.
- Manual transfer confirmation.

### 10.3 E2E

- EO membuat proyek → klien buka portal → bayar → status PAID.
- Show Director shift → vendor menerima update.
- Vendor offline → reconnect → resync.
- Kru check-in → profit terupdate.

### 10.4 Load

- 100 koneksi SSE per proyek.
- 5 shift beruntun; latensi <1 detik.
- Broadcast ke semua koneksi.

### 10.5 Security

- Cross-tenant access.
- Token leakage via referrer.
- PIN brute force.
- Webhook signature palsu.
- File access control.

---

## 11. Sprint Mapping

> **Baseline pilot-first:** Phase 0 (1 minggu) + 4 sprint (8 minggu) = 9 minggu.
> Backlog lengkap dan task post-pilot ada di `../todo.md`.

| Sprint | Fokus | Deliverable |
|---|---|---|
| **Sprint 1** | Fondasi | Auth, organizations/memberships, proyek, portal shell, import Excel/CSV, magic link, PIN |
| **Sprint 2** | Uang & brief | Termin, Midtrans, webhook, upload bukti, brief lock, CR dual approval |
| **Sprint 3** | Hari-H | Rundown CRUD, Rust SSE, shift, broadcast, PWA offline, vendor filter |
| **Sprint 4** | Kru & pilot | Crew assignment, double booking, profit, expense, WA manual share, uji 5 EO |

Catatan:

- Import Excel masuk Sprint 1 karena menentukan adopsi.
- WA otomatis (outbox + scheduler) masuk **post-pilot**; pilot memakai
  “Salin link WA”.
- Billing page/quota/PDF, QR/tracking, dan analytics juga post-pilot.
- Xendit split payout tidak masuk MVP.

---

## 12. Risiko Teknis

| Risiko | Mitigasi |
|---|---|
| Rust gateway memakan waktu | Timebox 3–4 hari; fallback Reverb |
| WA provider diblokir | Interface provider; siapkan Meta Cloud API |
| KYC payment gateway lama | Ajukan Minggu 1; manual transfer untuk pilot |
| SSE putus saat acara | Heartbeat, resync snapshot, fallback WA broadcast |
| Data entry membebani EO | Import Excel + copy event + done-for-you onboarding |
| Cross-tenant leak | Global scope + policy + test isolasi wajib |
| Weekend support | On-call nyata + runbook + monitoring |

---

## 13. Definition of Ready

Sebuah tiket boleh masuk sprint jika sudah punya:

- tujuan & acceptance criteria,
- endpoint/komponen yang disentuh,
- aturan permission,
- edge case utama,
- test case minimal,
- desain UI (jika menyentuh layar).

## 14. Definition of Done

- Test unit/feature lulus.
- Tidak ada query lintas tenant tanpa scope.
- Error message bahasa Indonesia.
- Tidak ada data sensitif di log.
- Review UI di 360px.
- Dokumentasi endpoint diperbarui.

---

## 15. Yang Masih Ditunda

- Xendit XenPlatform (sub-account + split).
- GPS check-in.
- E-signature.
- Vendor account/directory.
- White-label domain.
- Auto-recurring kartu.
- Event financing.
- Multi-bahasa/multi-timezone.
