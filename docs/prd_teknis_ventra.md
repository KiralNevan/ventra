# Product Requirements Document (PRD) & Spesifikasi Pengembangan — Ventra (MVP)

**Produk:** Ventra — Event & Crew Operating System  
**Versi:** 2.1 (Fokus Pengembangan Produk & Teknis MVP)  
**Tanggal:** 5 Desember 2026  
**Fokus Dokumen:** Persona, Ruang Lingkup MVP, Spesifikasi Fungsional, Arsitektur Sistem, Roadmap Sprint, & 4 Diagram UML

> **Catatan:** Keputusan produk final ada di `00_keputusan_produk.md`; desain
> teknis ada di `07_technical_design.md`. Jika ada perbedaan, dua dokumen
> tersebut yang berlaku.

## 1. Tujuan Pengembangan MVP

Membangun versi awal (**MVP**) aplikasi web/PWA **Ventra** yang ringan, *mobile-first*, dan siap dipakai di lapangan oleh EO/WO pada akhir pekan. Fokus utama MVP adalah menyelesaikan dua titik paling krusial: **arus kas & kepastian *brief* sebelum acara**, serta **sinkronisasi *rundown* *real-time* di Hari-H**.

## 2. Persona & Hak Akses (*Role Matrix*)

| Persona | Metode Akses | Hak Akses Utama |
| :--- | :--- | :--- |
| Pemilik / Admin EO | Login Email/Google (Dashboard Web) | CRUD proyek, kontrak, termin pembayaran, *brief*, kru *freelance*, pengeluaran, dan laporan profit |
| Show Director | Login / Tautan Khusus Operator (PWA) | Mengendalikan status sesi *Live Rundown*, menggeser waktu (*auto-shift*), dan kirim *broadcast* darurat |
| Klien Acara | *Magic Link* + Opsi PIN 4 Digit (Tanpa *Login*) | Melihat progres, menyetujui/mengunci *brief*, mengajukan *Change Request*, dan membayar termin QRIS/VA |
| Vendor Pendukung | *Magic Link* *Read-Only* (Tanpa *Login*) | Melihat *Live Rundown* *real-time* dengan filter khusus perannya (MC, Katering, Sound, Foto/Video) |
| Kru *Freelance* | *Magic Link* / Login Ringan (PWA) | Melihat jadwal penugasan, melakukan *check-in* lokasi Hari-H, dan melihat status *fee* |

## 3. Ruang Lingkup Pengembangan

### 3.1 Masuk MVP (Fase 1)
- Manajemen proyek acara & pembuatan *Single-Link Client Portal* (`ventra.id/p/{slug}`).
- Penjadwalan termin pembayaran otomatis (QRIS/VA) dan pengingat WA (H-7 & H-1).
- Pengelolaan *brief*, penguncian final H-3, dan tiket *Change Request* berbayar.
- *Live Dynamic Rundown* (*auto-shift* *real-time*, filter peran vendor, *broadcast* darurat, *offline cache* PWA).
- Database kru *freelance*, validasi bentrok tanggal (*double-booking alert*), *check-in* lokasi, dan kalkulator profit bersih proyek.

### 3.2 Ditunda ke Fase Berikutnya (*Out of Scope*)
- *Split payout* otomatis dari satu pembayaran klien ke banyak rekening vendor/kru.
- Direktori *marketplace* pencarian kru/vendor antar-EO.
- Fasilitas pembiayaan modal kerja acara (*event financing*).
- Galeri *proofing* foto/video resolusi tinggi dengan *auto-unlock*.

## 4. Spesifikasi Fungsional, User Stories, & Acceptance Criteria

### FR-01: Single-Link Client Portal (Must Have)
- **User Story:** Sebagai Admin EO, saya ingin menghasilkan satu tautan portal per acara agar klien dapat memantau proyek tanpa harus mendaftar akun.
- **Acceptance Criteria:**
  - Sistem membuat *magic token* acak unik (minimal 128-bit) untuk setiap proyek.
  - Halaman portal responsif di *browser* HP tanpa *login* (dengan opsi proteksi PIN 4 digit).
  - Menampilkan *branding* *"Powered by Ventra"* untuk paket Starter dan logo kustom EO (*white-label*) untuk paket Pro.

### FR-02: Termin Pembayaran & Notifikasi WA Otomatis (Must Have)
- **User Story:** Sebagai Admin EO, saya ingin sistem membuat tautan bayar QRIS/VA dan menagih termin otomatis lewat WA agar pembayaran tepat waktu.
- **Acceptance Criteria:**
  - Admin dapat membagi nilai kontrak ke beberapa termin (nominal atau persentase) dengan tanggal jatuh tempo.
  - Klien dapat memicu pembuatan QRIS / *Virtual Account* aktif langsung dari portal.
  - *Scheduler* harian otomatis mengirim pesan WA pada H-7 dan H-1 untuk termin berstatus `UNPAID`.
  - Endpoint *webhook* *payment gateway* memverifikasi *signature*, mengubah status termin menjadi `PAID`, mengirim kuitansi WA, dan memperbarui saldo masuk proyek.

### FR-03: Pengunci *Brief* H-3 & *Change Request* (Must Have)
- **User Story:** Sebagai Pemilik EO, saya ingin mengunci *brief* final sebelum Hari-H agar permintaan perubahan mendadak tercatat beserta biaya tambahannya.
- **Acceptance Criteria:**
  - Sebelum dikunci, Admin dan Klien dapat meninjau dokumen *brief* dan lampiran *moodboard*.
  - Aksi **"Kunci Brief Final"** menyimpan `locked_at` dan menonaktifkan edit langsung.
  - Perubahan setelah terkunci dibuat sebagai tiket `ChangeRequest` berisi deskripsi dan `extra_fee`.
  - Persetujuan dua pihak otomatis menambahkan `extra_fee` ke nominal termin pelunasan terakhir.

### FR-04: *Live Dynamic Rundown* (*Auto-Shift Real-Time*) (Must Have)
- **User Story:** Sebagai Show Director, saya ingin menggeser jadwal sesi yang molor dalam satu ketukan agar seluruh vendor langsung menerima pembaruan *real-time*.
- **Acceptance Criteria:**
  - Vendor dapat menyaring tampilan *rundown* berdasarkan tag peran (`MC`, `Katering`, `Dekor`, `Sound`, `Foto/Video`).
  - Tombol `+5`, `+15`, atau `+30 menit` menggeser `scheduled_start` dan `scheduled_end` seluruh sesi setelahnya secara atomik di database dan mem-publish update via WebSocket/SSE dalam `< 1 detik`.
  - Fitur *broadcast* darurat menampilkan *banner* notifikasi langsung di bagian atas layar semua vendor.
  - Service Worker PWA menyimpan *snapshot* *rundown* terakhir di *local storage/IndexedDB* agar tetap terbaca saat offline.

### FR-05: Manajemen Kru *Freelance* & Profit Proyek (Should Have)
- **User Story:** Sebagai Pemilik EO, saya ingin mencegah bentrok jadwal kru dan melihat profit bersih acara secara *real-time*.
- **Acceptance Criteria:**
  - Sistem menampilkan peringatan bentrok jika kru yang dipilih sudah memiliki penugasan aktif pada `event_date` yang sama.
  - Kru dapat menekan tombol *check-in* di HP yang merekam `checked_in_at` dan koordinat GPS.
  - Ringkasan proyek menghitung otomatis: `Profit Bersih = SUM(Termin PAID) - (SUM(Fee Kru + Transport) + SUM(ExpenseItem))`.

## 5. Kebutuhan Non-Fungsional & Arsitektur Sistem

### 5.1 Kebutuhan Non-Fungsional (*NFR*)
- **Latensi *Real-Time*:** Propagasi update *Live Rundown* `< 1 detik` untuk minimal 100 koneksi simultan per acara.
- **Ketersediaan (*Uptime*):** Minimal `99,9%`, khususnya pada jam operasional puncak akhir pekan (Jumat 17.00 – Minggu 23.00 WIB).
- **Keamanan:** Enkripsi TLS/HTTPS, isolasi data antar-organisasi (*multi-tenant*), validasi *signature* webhook pembayaran, dan token acak tidak tertebak untuk *magic link*.

### 5.2 Rekomendasi *Tech Stack* & Endpoint API Inti
- **Frontend:** Next.js / React + Tailwind CSS + PWA (Service Worker untuk *offline cache*).
- **Backend & Database:** Go / Node.js / Laravel API + PostgreSQL (relasional) + Redis (Pub/Sub WebSocket & *job queue*).
- **Integrasi Eksternal:** Midtrans / Xendit (QRIS & VA), WhatsApp Business API.

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/projects` | Membuat proyek acara baru dan menghasilkan *magic token* |
| `POST` | `/api/terms/{id}/checkout` | Membuat transaksi QRIS/VA ke *payment gateway* |
| `POST` | `/api/webhooks/payment` | Menerima status lunas otomatis dan memicu kuitansi WA |
| `POST` | `/api/projects/{id}/brief/lock` | Mengunci *brief* final proyek |
| `POST` | `/api/projects/{id}/change-requests` | Membuat dan menyetujui tiket revisi berbayar |
| `PATCH` | `/api/events/{id}/rundown/shift` | Menggeser waktu sesi & *broadcast* WebSocket `rundown_updated` |
| `POST` | `/api/assignments/{id}/check-in` | Mencatat kehadiran dan lokasi kru *freelance* |

## 6. Roadmap Sprint Pengembangan MVP (Pilot-first 9 Minggu)

> **Baseline eksekusi:** Phase 0 (1 minggu) + 4 sprint (8 minggu). Detail
> backlog ada di `todo.md`. Sprint 4 memakai WA manual; otomatisasi WA masuk
> post-pilot.

| Sprint | Durasi | Fokus Deliverable |
| :--- | :--- | :--- |
| Phase 0 | Minggu 1 | Setup repo, staging, CI, design token, email transaksional, modul payment |
| Sprint 1 | Minggu 2–3 | Autentikasi multi-tenant, organisasi, CRUD proyek, *magic link*, *client portal* dasar, import Excel/CSV |
| Sprint 2 | Minggu 4–5 | Termin pembayaran, Midtrans (QRIS/VA + webhook), pengunci *brief*, *change request*, bukti transfer manual |
| Sprint 3 | Minggu 6–7 | *Live Dynamic Rundown*, SSE *auto-shift*, filter peran vendor, *broadcast*, *offline cache* PWA |
| Sprint 4 | Minggu 8–9 | Kru *freelance* (bentrok & *check-in*), profit proyek, WA manual, uji lapangan 5 EO |

## 7. Diagram-Diagram UML

### 7.1 Use Case Diagram

```mermaid
flowchart LR
    Owner(["Pemilik / Admin EO"])
    SD(["Show Director"])
    Client(["Klien"])
    Vendor(["Vendor Pendukung"])
    Crew(["Kru Freelance"])
    PG(["Payment Gateway"])

    subgraph Ventra["Sistem Ventra (MVP)"]
        UC1["Buat Proyek & Magic Link"]
        UC2["Atur Termin & Tagih via WA"]
        UC3["Kelola & Kunci Brief (H-3)"]
        UC4["Ajukan & Setujui Change Request"]
        UC5["Bayar Termin (QRIS / VA)"]
        UC6["Kendalikan Live Rundown (Auto-Shift)"]
        UC7["Pantau Live Rundown per Peran"]
        UC8["Jadwalkan Kru & Cek Bentrok"]
        UC9["Check-in Lokasi & Rekap Fee"]
        UC10["Lihat Profit Bersih Proyek"]
    end

    Owner --> UC1
    Owner --> UC2
    Owner --> UC3
    Owner --> UC4
    Owner --> UC8
    Owner --> UC10

    SD --> UC6

    Client --> UC3
    Client --> UC4
    Client --> UC5

    Vendor --> UC7
    Crew --> UC7
    Crew --> UC9

    UC5 --> PG
    UC2 --> PG
```

### 7.2 Activity Diagram (Pra-Event ke Eksekusi Hari-H)

```mermaid
flowchart TD
    Start(["Mulai Proyek Baru"]) --> A["Admin EO Input Data Acara, Brief, & Termin"]
    A --> B["Sistem Generate Magic Link Portal Klien"]
    B --> C["Klien Review Brief & Bayar DP via QRIS/VA"]
    C --> D{"Sudah H-3 Acara?"}
    D -- "Belum" --> E["Klien & EO Edit Brief Bersama"]
    E --> D
    D -- "Ya" --> F["Klien Klik Kunci Brief Final"]
    F --> G{"Ada Permintaan Revisi Baru?"}
    G -- "Ya" --> H["Sistem Buat Tiket Change Request + Biaya Tambahan"]
    H --> I{"Disetujui EO & Klien?"}
    I -- "Ya" --> J["Update Brief & Tambahkan ke Tagihan Pelunasan"]
    I -- "Tidak" --> K["Pertahankan Brief Lama"]
    J --> L["Masuk Hari-H: Aktifkan Live Rundown"]
    K --> L
    G -- "Tidak" --> L
    L --> M["Show Director Jalankan Sesi Acara"]
    M --> N{"Sesi Acara Molor?"}
    N -- "Ya" --> O["Klik Auto-Shift (+15 Menit)"]
    O --> P["Broadcast Jadwal Baru Real-Time ke Semua Vendor"]
    P --> Q{"Semua Sesi Selesai?"}
    N -- "Tidak" --> Q
    Q -- "Belum" --> M
    Q -- "Ya" --> R["Tutup Acara & Hitung Profit Bersih Proyek"]
    R --> End(["Selesai"])
```

### 7.3 Sequence Diagram (*Real-Time Auto-Shift Rundown* & Pembayaran Termin)

```mermaid
sequenceDiagram
    actor SD as Show Director
    actor Ven as Vendor (MC / Katering)
    actor Cli as Klien
    participant FE as Web / PWA Client
    participant API as Backend API
    participant RT as Realtime Broker (WS)
    participant PG as Payment Gateway
    participant WA as WhatsApp Gateway

    Note over SD,RT: Skenario 1: Auto-Shift Live Rundown (Hari-H)
    Ven->>RT: Subscribe channel "event:{id}:rundown"
    SD->>FE: Klik "Molor +15 Menit" pada Sesi Akad
    FE->>API: PATCH /api/events/{id}/rundown/shift (+15m)
    API->>API: Hitung ulang start_time & end_time sesi berikutnya
    API->>RT: Publish event "rundown_updated" (payload jadwal baru)
    RT-->>Ven: Push update jadwal real-time (< 1 detik)
    API-->>FE: 200 OK (Konfirmasi jadwal tergeser)

    Note over Cli,WA: Skenario 2: Pelunasan Termin via Magic Link
    Cli->>FE: Buka Client Portal & Klik "Bayar Termin 2"
    FE->>API: POST /api/terms/{id}/checkout
    API->>PG: Create QRIS / Virtual Account Invoice
    PG-->>API: Return payment_url / QR string
    API-->>FE: Tampilkan QRIS ke Klien
    Cli->>PG: Selesaikan Pembayaran
    PG->>API: Webhook "payment.succeeded"
    API->>API: Update status termin = PAID & rekalkulasi arus kas
    API->>WA: Kirim kuitansi lunas ke Klien & notif ke Admin EO
```

### 7.4 Class Diagram

```mermaid
classDiagram
    class Organization {
        +UUID id
        +String name
        +String logoUrl
        +String planTier
        +createProject()
    }

    class EventProject {
        +UUID id
        +String title
        +Date eventDate
        +String venue
        +String magicToken
        +Decimal contractValue
        +String status
        +lockBrief()
        +calculateNetProfit()
    }

    class PaymentTerm {
        +UUID id
        +String label
        +Decimal amount
        +Date dueDate
        +String paymentStatus
        +String gatewayRefId
        +generatePaymentLink()
        +markAsPaid()
    }

    class BriefDocument {
        +UUID id
        +Text content
        +Boolean isLocked
        +DateTime lockedAt
        +Integer version
    }

    class ChangeRequest {
        +UUID id
        +String description
        +Decimal extraFee
        +String approvalStatus
        +approve()
        +reject()
    }

    class RundownItem {
        +UUID id
        +String sessionName
        +DateTime scheduledStart
        +DateTime scheduledEnd
        +String targetRole
        +String itemStatus
        +shiftMinutes(minutes)
    }

    class CrewMember {
        +UUID id
        +String fullName
        +String phone
        +String skillRole
        +Decimal defaultFee
        +checkAvailability(date)
    }

    class CrewAssignment {
        +UUID id
        +Decimal agreedFee
        +Decimal transportAllowance
        +DateTime checkedInAt
        +checkIn(lat, lng)
    }

    class ExpenseItem {
        +UUID id
        +String category
        +String vendorName
        +Decimal amount
    }

    Organization "1" --> "*" EventProject : manages
    Organization "1" --> "*" CrewMember : has_pool
    EventProject "1" --> "*" PaymentTerm : schedules
    EventProject "1" --> "1" BriefDocument : contains
    BriefDocument "1" --> "*" ChangeRequest : tracks
    EventProject "1" --> "*" RundownItem : sequences
    EventProject "1" --> "*" CrewAssignment : assigns
    CrewMember "1" --> "*" CrewAssignment : booked_in
    EventProject "1" --> "*" ExpenseItem : incurs
```
