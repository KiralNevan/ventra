# 03 — Arsitektur Sistem, Database SQL, & Kontrak API — Ventra

**Produk:** Ventra — Event & Crew Operating System  
**Versi:** 1.0 (Modular Docs)  
**Tanggal:** 5 Desember 2026

> **Catatan:** Desain teknis final ada di `07_technical_design.md`. Jika ada
> perbedaan kontrak API atau model data, dokumen tersebut yang berlaku.

## 1. Kebutuhan Non-Fungsional (*NFR*)

- **Latensi *Real-Time*:** Propagasi pembaruan *Live Rundown* `< 1 detik` (p95) untuk minimal 100 koneksi WebSocket simultan per acara.
- **Performa API:** Waktu respons rata-rata endpoint REST API `< 300 ms`.
- **Ketersediaan (*Uptime*):** Minimal `99,9%`, dengan prioritas pemantauan (*alerting*) khusus jam puncak akhir pekan (Jumat 17.00 – Minggu 23.00 WIB).
- **Ketahanan *Offline*:** PWA memanfaatkan *Service Worker* + *IndexedDB/localStorage* untuk menyimpan *snapshot* *rundown* terakhir saat sinyal gedung resepsi hilang.
- **Keamanan:** Enkripsi TLS 1.3, isolasi data *multi-tenant* berbasis `organization_id` dari JWT, verifikasi *HMAC signature* webhook *payment gateway*, dan *rate limiting* pada endpoint publik *magic link*.

## 2. Rekomendasi Tech Stack & Diagram Arsitektur

- **Frontend:** Next.js / React + Tailwind CSS + PWA (Service Worker).
- **Backend:** Go / Node.js / Laravel API + WebSocket/SSE Broker.
- **Database & Cache:** PostgreSQL (utama) + Redis (Pub/Sub *realtime* & *job queue*).
- **Storage & Integrasi:** S3-compatible Object Storage, Midtrans/Xendit (QRIS/VA), WhatsApp Business API.

```mermaid
flowchart TB
    subgraph ClientLayer["Perangkat Pengguna (Browser / PWA)"]
        AdminUI["Dashboard Web (Admin EO)"]
        SDUI["Show Control PWA (Show Director)"]
        MagicUI["Magic Link PWA (Klien / Vendor / Kru)"]
    end

    subgraph AppLayer["Backend Services"]
        API["REST API Server (Auth, Projects, Billing, Crew)"]
        WS["WebSocket / SSE Broker (Live Rundown)"]
        Worker["Background Worker (Cron WA & Webhook)"]
    end

    subgraph DataLayer["Data & State"]
        PGDB[("PostgreSQL (Primary Database)")]
        Redis[("Redis (Pub/Sub & Job Queue)")]
        ObjStore[("Object Storage (Logo, Kontrak, Moodboard)")]
    end

    subgraph External["Layanan Pihak Ketiga"]
        PayGW["Payment Gateway (Midtrans / Xendit)"]
        WAGW["WhatsApp Business API"]
    end

    AdminUI --> API
    SDUI --> API
    SDUI <--> WS
    MagicUI --> API
    MagicUI <--> WS

    API --> PGDB
    API --> Redis
    API --> ObjStore
    WS <--> Redis
    Worker --> PGDB
    Worker <--> Redis

    API --> PayGW
    PayGW -- "Webhook Lunas" --> API
    Worker --> WAGW
```

## 3. Skema Database Inti (PostgreSQL DDL)

```sql
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    logo_url TEXT,
    plan_tier VARCHAR(20) NOT NULL DEFAULT 'STARTER', -- STARTER, PRO
    plan_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'OWNER', -- OWNER, ADMIN, SHOW_DIRECTOR
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE event_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    client_phone VARCHAR(30) NOT NULL,
    event_date DATE NOT NULL,
    venue VARCHAR(255),
    contract_value NUMERIC(14,2) NOT NULL DEFAULT 0,
    client_token VARCHAR(64) UNIQUE NOT NULL,
    rundown_token VARCHAR(64) UNIQUE NOT NULL,
    portal_pin_hash TEXT,
    is_paid_per_event BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- DRAFT, ACTIVE, COMPLETED, CANCELLED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_terms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES event_projects(id) ON DELETE CASCADE,
    label VARCHAR(100) NOT NULL,
    amount NUMERIC(14,2) NOT NULL,
    due_date DATE NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID', -- UNPAID, PENDING, PAID
    gateway_ref_id VARCHAR(120),
    payment_url TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE brief_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID UNIQUE NOT NULL REFERENCES event_projects(id) ON DELETE CASCADE,
    content TEXT NOT NULL DEFAULT '',
    attachment_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    version INT NOT NULL DEFAULT 1,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    locked_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE change_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brief_id UUID NOT NULL REFERENCES brief_documents(id) ON DELETE CASCADE,
    requested_by VARCHAR(50) NOT NULL, -- CLIENT, EO
    description TEXT NOT NULL,
    extra_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rundown_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES event_projects(id) ON DELETE CASCADE,
    order_index INT NOT NULL,
    session_name VARCHAR(200) NOT NULL,
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    target_roles JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
    notes TEXT,
    item_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' -- PENDING, IN_PROGRESS, DONE
);

CREATE TABLE crew_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    skill_role VARCHAR(80) NOT NULL,
    default_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE crew_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES event_projects(id) ON DELETE CASCADE,
    crew_member_id UUID NOT NULL REFERENCES crew_members(id) ON DELETE CASCADE,
    agreed_fee NUMERIC(12,2) NOT NULL,
    transport_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
    checkin_token VARCHAR(64) UNIQUE NOT NULL,
    checked_in_at TIMESTAMPTZ,
    checkin_lat DOUBLE PRECISION,
    checkin_lng DOUBLE PRECISION,
    UNIQUE(project_id, crew_member_id)
);

CREATE TABLE expense_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES event_projects(id) ON DELETE CASCADE,
    category VARCHAR(80) NOT NULL,
    vendor_name VARCHAR(150),
    amount NUMERIC(14,2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_org_date ON event_projects(organization_id, event_date);
CREATE INDEX idx_rundown_project_order ON rundown_items(project_id, order_index);
CREATE INDEX idx_terms_due_status ON payment_terms(due_date, payment_status);
```

## 4. Kontrak REST API & Event WebSocket

### 4.1 Daftar Endpoint REST API

| Method | Endpoint | Autentikasi | Ringkasan Request & Response |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/projects` | JWT (Admin) | Input data acara & kontrak; respons `project_id`, `client_url`, dan `rundown_url`. |
| `GET` | `/api/v1/portal/{client_token}` | Publik / PIN | Respons ringkasan proyek, termin pembayaran, *brief*, dan *change requests*. |
| `POST` | `/api/v1/terms/{id}/checkout` | Publik (Token) | Memicu *payment gateway* membuat QRIS/VA; respons `payment_url` & `qr_string`. |
| `POST` | `/api/v1/webhooks/payment` | HMAC Signature | Menerima callback lunas, update status `PAID`, dan antrekan kuitansi WA. |
| `POST` | `/api/v1/projects/{id}/brief/lock` | JWT / Client Token | Mengunci *brief* final dan menyimpan `locked_at`. |
| `POST` | `/api/v1/projects/{id}/change-requests` | JWT / Client Token | Membuat tiket revisi berbayar; `PATCH .../approve` menambah tagihan pelunasan. |
| `PATCH` | `/api/v1/projects/{id}/rundown/shift` | JWT (SD/Admin) | Payload `{ "from_item_id", "shift_minutes" }`; geser jadwal & *broadcast* WS. |
| `POST` | `/api/v1/projects/{id}/rundown/broadcast` | JWT (SD/Admin) | Payload `{ "message", "severity" }`; kirim *sticky alert* ke seluruh vendor. |
| `POST` | `/api/v1/assignments/{checkin_token}/check-in` | Publik (Token) | Merekam `checked_in_at` serta koordinat GPS kru di lokasi. |
| `GET` | `/api/v1/projects/{id}/profit-summary` | JWT (Admin) | Respons total kontrak, total masuk, total *fee* kru, pengeluaran, dan profit bersih. |

### 4.2 Contoh Payload Event WebSocket (`event:{project_id}:rundown`)

```json
{
  "event": "rundown_updated",
  "project_id": "a1b2c3d4-...",
  "shift_minutes": 15,
  "updated_by": "Show Director",
  "updated_at": "2026-12-05T10:15:00+07:00",
  "items": [
    {
      "id": "item-02",
      "session_name": "Prosesi Akad Nikah",
      "scheduled_start": "2026-12-05T09:15:00+07:00",
      "scheduled_end": "2026-12-05T10:15:00+07:00",
      "target_roles": ["MC", "Foto/Video", "Sound"],
      "item_status": "IN_PROGRESS"
    }
  ]
}
```

## 5. Lapisan Pembayaran

Desain dan implementasi pembayaran dipisahkan ke dokumen tersendiri agar alur
uang tidak tercampur dengan rundown:

- Keputusan gateway, dua alur pembayaran, dan state machine:
  [`06_payment_architecture.md`](./06_payment_architecture.md)
- Kode siap tempel untuk Laravel:
  [`payments-module.md`](./payments-module.md)

Ringkasnya: Midtrans Snap untuk tagihan Ventra ke EO; transfer manual untuk
pilot pembayaran klien ke EO; Xendit XenPlatform untuk split payment setelah
validasi. Ventra tidak menampung dana klien.
