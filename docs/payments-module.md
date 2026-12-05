# Ventra Payments Module

Fondasi pembayaran untuk Ventra di stack **Laravel + React/Inertia**. Modul ini
memisahkan dua alur uang yang berbeda:

1. **EO membayar Ventra** — invoice langganan Pro / Pay-Per-Event (Midtrans Snap).
2. **Klien membayar EO** — termin proyek/DP/pelunasan (manual transfer untuk
   pilot, Xendit XenPlatform untuk fase berikutnya).

> Prinsip utama: **Ventra tidak menampung dana klien.** Dana klien harus masuk
> langsung ke rekening/sub-account EO. Menampung lalu meneruskan dana berisiko
> dianggap layanan payment/escrow dan butuh izin atau mitra berizin.

> **Status di repo Ventra:** modul sudah terpasang di `app/Payments` dan
> `tests/Feature/PaymentFlowTest.php` sudah lulus. Bagian **Instalasi** di bawah
> adalah panduan jika ingin memindahkan modul ke project Laravel lain.

## Isi Modul

| Bagian | Fungsi |
|---|---|
| `app/Payments/Contracts/Payable.php` | Kontrak untuk apa pun yang bisa dibayar (invoice, termin) |
| `app/Payments/Contracts/PaymentGateway.php` | Kontrak driver gateway |
| `app/Payments/Gateways/MidtransGateway.php` | Snap create + verifikasi signature + parsing webhook |
| `app/Payments/Gateways/ManualTransferGateway.php` | Fallback pilot tanpa gateway |
| `app/Payments/Services/PaymentService.php` | Buat transaksi, proses webhook, konfirmasi manual |
| `app/Payments/Models/BillingInvoice.php` | Invoice Ventra ke EO |
| `app/Payments/Models/PaymentTransaction.php` | Percobaan pembayaran (polymorphic ke payable) |
| `app/Payments/Models/WebhookEvent.php` | Audit + idempotensi webhook |
| `app/Payments/Models/PaymentAccount.php` | Akun gateway per EO (disiapkan untuk Xendit) |
| `database/migrations/*` | Skema tabel |
| `routes/payments.php` | Endpoint webhook |

## Instalasi

Anggap folder ini adalah sebagian dari root aplikasi Laravel. Kalau kamu sudah
punya project Laravel di folder lain:

1. Copy `app/Payments` ke `app/Payments`.
2. Copy `config/payments.php` ke `config/payments.php`.
3. Copy `database/migrations/*` ke `database/migrations/`.
4. Copy `routes/payments.php` ke `routes/payments.php`.
5. Copy `tests/Feature/PaymentFlowTest.php` ke `tests/Feature/` (opsional, untuk test).
6. Daftarkan provider di `bootstrap/providers.php`:

```php
App\Payments\Providers\PaymentServiceProvider::class,
```

7. Tambahkan env berikut ke `.env`:

```env
APP_TIMEZONE=Asia/Jakarta

PAYMENT_GATEWAY=midtrans

MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_FINISH_URL=http://localhost:8000/payments/finish

MANUAL_PAYMENT_INSTRUCTIONS="Transfer ke rekening EO. Upload bukti transfer di portal."
MANUAL_PAYMENT_QR_STRING=
```

8. Jalankan:

```bash
php artisan migrate
php artisan config:clear
```

> Modul ini memakai tipe PostgreSQL `jsonb` dan `timestamptz`. SQLite cukup
> untuk unit test, tetapi produksi sebaiknya PostgreSQL.

Provider akan memuat route dengan prefix `/api`, sehingga endpoint webhook
menjadi:

```
POST /api/webhooks/midtrans
```

Kalau kamu lebih suka menaruh route langsung di `routes/api.php`, jangan
daftarkan route dari provider (agar tidak dobel), lalu copy isi
`routes/payments.php` ke sana.

## Konfigurasi Midtrans

1. Buat akun Midtrans Sandbox.
2. Ambil **Server Key** dan **Client Key** dari dashboard.
3. Set **Payment Notification URL** ke:

```
https://domain-kamu.com/api/webhooks/midtrans
```

4. Set **Finish URL** ke halaman sukses/finish di frontend.
5. Untuk development lokal, gunakan `ngrok http 8000` dan daftarkan URL ngrok.

Midtrans Snap mengembalikan `redirect_url`. Frontend cukup mengarahkan pengguna
ke URL tersebut. Kalau nanti ingin QR/VA tampil langsung di dalam portal, ganti
driver ke Core API `charge` — kontrak `PaymentGateway` tidak perlu berubah.

## Cara Pakai

### Invoice Ventra ke EO

```php
use App\Payments\Enums\GatewayName;
use App\Payments\Models\BillingInvoice;
use App\Payments\Services\PaymentService;

$invoice = BillingInvoice::create([
    'organization_id' => $organization->id,
    'type' => 'PRO_MONTHLY',
    'amount' => 199_000,
    'due_date' => now()->addDays(7),
    'meta' => [
        'customer' => [
            'first_name' => $organization->name,
            'email' => $owner->email,
            'phone' => $owner->phone,
        ],
    ],
]);

$transaction = app(PaymentService::class)
    ->createPayment($invoice, GatewayName::MIDTRANS);

return redirect()->away($transaction->payment_url);
```

### Termin klien ke EO (pilot manual)

```php
$transaction = app(PaymentService::class)
    ->createPayment($term, GatewayName::MANUAL);

// Setelah admin memverifikasi bukti transfer:
app(PaymentService::class)->confirmManually(
    $transaction,
    'Transfer BCA 5 Des 2026, ref 123456',
);
```

### Integrasi `PaymentTerm` yang sudah ada

Tambahkan trait dan implementasikan `Payable` pada model termin milikmu:

```php
use App\Payments\Concerns\HasPayments;
use App\Payments\Contracts\Payable;
use App\Payments\Models\PaymentTransaction;

class PaymentTerm extends Model implements Payable
{
    use HasPayments;

    public function paymentOrganizationId(): string
    {
        return $this->project->organization_id;
    }

    public function paymentAmount(): int
    {
        return (int) $this->amount;
    }

    public function paymentDescription(): string
    {
        return "Termin {$this->label}";
    }

    public function paymentCustomer(): array
    {
        return [
            'first_name' => $this->project->client_name,
            'phone' => $this->project->client_phone,
        ];
    }

    public function paymentIsPayable(): bool
    {
        return $this->payment_status === 'UNPAID';
    }

    public function markPaid(PaymentTransaction $transaction): void
    {
        $this->forceFill([
            'payment_status' => 'PAID',
            'paid_at' => $transaction->paid_at ?? now(),
            'gateway_ref_id' => $transaction->gateway_reference,
        ])->save();
    }
}
```

Aktifkan morph map di `AppServiceProvider::boot()` supaya `payable_type` stabil:

```php
use Illuminate\Database\Eloquent\Relations\Relation;

Relation::enforceMorphMap([
    'billing_invoice' => \App\Payments\Models\BillingInvoice::class,
    'payment_term' => \App\Models\PaymentTerm::class,
]);
```

## Alur Webhook

```
Midtrans
   │  POST /api/webhooks/midtrans
   ▼
Controller
   │  verifikasi SHA512 signature
   ▼
PaymentService
   │  simpan webhook_events (unique gateway + event_id)
   │  cari payment_transactions by external_id
   │  lock baris, cek nominal, update status
   ▼
Payable::markPaid()
   │
   ├─ event PaymentSucceeded
   └─ job SendPaymentReceipt
```

Yang **tidak** boleh dilakukan:

- Menandai `PAID` dari halaman redirect frontend.
- Mempercayai nominal dari request client.
- Memproses webhook tanpa verifikasi signature.
- Memproses event yang sama dua kali.

## Idempotensi

- `webhook_events` punya unique `(gateway, event_id)`.
- `payment_transactions` punya unique `(gateway, external_id)`.
- Event yang sudah `PROCESSED` langsung dikembalikan tanpa efek samping.
- Event `FAILED` boleh diproses ulang saat Midtrans retry.
- Update payable dilakukan di dalam satu DB transaction dengan `lockForUpdate()`.

## Status

`PaymentStatus`:

```
PENDING → PAID
PENDING → EXPIRED
PENDING → FAILED
PENDING → CANCELLED
PAID    → REFUNDED
```

Mapping Midtrans:

| Midtrans | Status internal |
|---|---|
| `settlement` | `PAID` |
| `capture` + `fraud_status=accept` | `PAID` |
| `capture` + fraud lain | `PENDING` |
| `pending` | `PENDING` |
| `deny` | `FAILED` |
| `cancel` | `CANCELLED` |
| `expire` | `EXPIRED` |
| `refund` / `partial_refund` | `REFUNDED` |
| `chargeback` / `partial_chargeback` | `REFUNDED` |

## Yang Belum Ada

- Driver Xendit XenPlatform (sub-account + split payment).
- Outbox notifikasi WA (job saat ini hanya stub).
- Scheduler invoice langganan dan pengingat H-7/H-1.
- Aktivasi paket (`plan_tier`, `plan_expires_at`) — buat listener untuk
  `PaymentSucceeded`.
- Refund otomatis dan rekonsiliasi harian.

## Checklist Test

- [ ] Signature valid → `200`.
- [ ] Signature salah → `403`.
- [ ] Webhook ganda → efek samping hanya sekali.
- [ ] Nominal webhook beda dengan transaksi → ditolak dan tercatat `FAILED`.
- [ ] `order_id` tidak dikenal → `200` dengan status `IGNORED`.
- [ ] `pending` lalu `settlement` → transaksi menjadi `PAID`.
- [ ] `expire` → transaksi menjadi `EXPIRED`.
- [ ] Konfirmasi manual hanya untuk gateway `manual`.
- [ ] `PaymentSucceeded` hanya terkirim sekali untuk satu transaksi.
- [ ] `PaymentTerm` dan `BillingInvoice` sama-sama bisa dibayar lewat kontrak
      `Payable`.
