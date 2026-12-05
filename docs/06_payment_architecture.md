# 06 — Arsitektur Pembayaran Ventra

**Produk:** Ventra — Event & Crew Operating System
**Versi:** 1.0
**Tanggal:** 5 Desember 2026
**Status:** Keputusan arsitektur + implementasi awal di `app/Payments`

## 1. Dua Alur Uang yang Harus Dipisah

| Alur | Siapa bayar | Uang masuk ke | Gateway | Modul |
|---|---|---|---|---|
| **A. Revenue Ventra** | EO → Ventra | Rekening Ventra | Midtrans Snap | `BillingInvoice` |
| **B. Termin proyek** | Klien → EO | Rekening/sub-account EO | Manual (pilot) → Xendit XenPlatform | `PaymentTerm` |

Menggabungkan keduanya ke satu rekening adalah kesalahan desain yang berisiko
regulasi. Ventra boleh menerima **fee-nya sendiri**, tetapi tidak boleh
menampung dana klien lalu meneruskannya ke EO tanpa izin/escrow berizin.

## 2. Keputusan Gateway

### A. EO membayar Ventra — Midtrans Snap

- QRIS 0,7%, VA ± Rp4.000, e-wallet 1,5–2%, kartu 2,9% + Rp2.000.
- Tidak ada biaya bulanan.
- MVP: invoice bulanan + pengingat WA, belum auto-recurring.
- Pay-Per-Event: invoice one-time, proyek aktif setelah `PAID`.
- Alasan: paling matang di Indonesia, Snap cepat diintegrasikan, dan tidak
  memaksa recurring berbasis kartu.

### B. Klien membayar EO — manual dulu, Xendit kemudian

**Fase 1 (pilot 5 EO):** transfer/QRIS statis milik EO + unggah bukti.
Admin memverifikasi lewat `PaymentService::confirmManually()`.
Cepat, aman, dan tidak menahan dana.

**Fase 2 (setelah validasi):** Xendit XenPlatform.

- Satu master account Ventra, satu sub-account per EO.
- Dana klien masuk ke sub-account EO, bukan ke Ventra.
- Split payment otomatis memotong komisi Ventra.
- Xendit menangani KYC dan settlement EO.

Alternatif: Midtrans Partner Checkout atau DOKU sub-account/split settlement.
Keduanya valid, tetapi XenPlatform paling jelas untuk model platform.

### Yang Tidak Dipakai

- **Stripe/Paddle** — tidak cocok untuk QRIS/VA dan pasar Indonesia.
- **Rekening Ventra sebagai penampung dana klien** — berisiko dianggap
  payment/escrow.
- **Auto-recurring kartu di MVP** — penetrasi kartu rendah dan menambah
  kompleksitas.

## 3. Skema Tabel

| Tabel | Fungsi |
|---|---|
| `billing_invoices` | Invoice Ventra ke EO (Pro/PPE) |
| `payment_transactions` | Percobaan pembayaran, polymorphic ke `BillingInvoice` atau `PaymentTerm` |
| `webhook_events` | Audit + idempotensi webhook |
| `payment_accounts` | Akun/sub-account gateway per EO (disiapkan untuk Xendit) |

`payment_terms` yang sudah ada di dokumen arsitektur tetap menjadi sumber
kebenaran untuk DP/pelunasan klien. Modul pembayaran hanya menambahkan
`payment_transactions` sebagai riwayat percobaan bayar.

## 4. State Machine

```
PENDING ──► PAID
   │
   ├──► EXPIRED
   ├──► FAILED
   ├──► CANCELLED
   └──► REFUNDED (dari PAID)
```

Aturan:

- `PAID` hanya boleh berasal dari webhook terverifikasi atau konfirmasi admin.
- Redirect frontend tidak pernah mengubah status.
- Nominal webhook harus sama dengan nominal transaksi.
- `PAID` tidak boleh mundur ke `PENDING`.

## 5. Alur Webhook Midtrans

```
Midtrans
   │ POST /api/webhooks/midtrans
   ▼
MidtransWebhookController
   │ verifikasi SHA512
   ▼
PaymentService
   │ simpan webhook_events (unique gateway + event_id)
   │ cari payment_transactions by external_id
   │ lock baris → cek nominal → update status
   ▼
Payable::markPaid()
   ├─ event PaymentSucceeded
   └─ job SendPaymentReceipt
```

Signature Midtrans:

```
SHA512(order_id + status_code + gross_amount + server_key)
```

`gross_amount` harus memakai string persis dari request, bukan hasil format
ulang dari database.

## 6. Idempotensi

- Unique `webhook_events(gateway, event_id)`.
- Unique `payment_transactions(gateway, external_id)`.
- Event `PROCESSED` dikembalikan tanpa efek samping.
- Event `FAILED` boleh diproses ulang saat gateway retry.
- Update payable memakai `lockForUpdate()` dalam satu transaksi database.
- `PaymentSucceeded` hanya dikirim saat transaksi benar-benar berubah menjadi
  `PAID`, bukan saat webhook duplikat datang.

## 7. Siapa Menanggung Biaya Gateway

Untuk pembayaran klien ke EO:

- Biaya gateway ditanggung EO dan ditampilkan di kalkulator profit.
- Contoh QRIS 0,7%: klien bayar Rp10.000.000 → potongan Rp70.000 →
  EO menerima Rp9.930.000 sebelum komisi Ventra.
- Jangan menambahkan *surcharge* ke klien tanpa memastikan aturan gateway
  membolehkan.

Untuk langganan Ventra:

- Biaya gateway adalah biaya revenue Ventra.
- Pro Rp199.000 via QRIS: biaya ± Rp1.400.
- VA: ± Rp4.000.

## 8. Implementasi

Kode ada di `app/Payments/` dan sudah terpasang di repo Ventra:

- `app/Payments/Contracts/Payable.php`
- `app/Payments/Contracts/PaymentGateway.php`
- `app/Payments/Gateways/MidtransGateway.php`
- `app/Payments/Gateways/ManualTransferGateway.php`
- `app/Payments/Services/PaymentService.php`
- `app/Payments/Models/*`
- `database/migrations/*`
- `routes/payments.php`

Panduan instalasi dan contoh penggunaan ada di
[`payments-module.md`](./payments-module.md).

## 9. Yang Belum Diimplementasikan

- Driver Xendit XenPlatform (sub-account + split).
- Outbox notifikasi WhatsApp (job masih stub).
- Scheduler invoice langganan + pengingat H-7/H-1.
- Aktivasi `plan_tier`/`plan_expires_at` (buat listener `PaymentSucceeded`).
- Refund otomatis dan rekonsiliasi harian.
- Halaman pembayaran/finish di frontend.

## 10. Checklist Sebelum Produksi

- [ ] Akun Midtrans production + KYC selesai.
- [ ] Notification URL production memakai HTTPS.
- [ ] `APP_TIMEZONE=Asia/Jakarta`.
- [ ] Secret key tidak masuk repo.
- [ ] Rate limit endpoint webhook.
- [ ] Alert jika `webhook_events.status = FAILED`.
- [ ] Rekonsiliasi transaksi `PENDING` yang kedaluwarsa.
- [ ] Audit log untuk konfirmasi manual.
- [ ] Kebijakan retensi data pembayaran.
- [ ] Review legal: alur dana klien ke EO dan komisi platform.
