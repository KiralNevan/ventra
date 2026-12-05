<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $invoice->number }}</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: DejaVu Sans, sans-serif; color: #111827; font-size: 12px; line-height: 1.5; margin: 0; }
        .page { padding: 36px 40px; }
        .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 18px; }
        .brand { font-size: 22px; font-weight: 800; letter-spacing: 2px; }
        .brand small { display: block; font-size: 8px; font-weight: 500; letter-spacing: 1.4px; color: #6b7280; margin-top: 4px; }
        .invoice-title { text-align: right; }
        .invoice-title h1 { margin: 0; font-size: 26px; letter-spacing: 1px; }
        .invoice-title p { margin: 4px 0 0; color: #6b7280; font-size: 10px; }
        .meta { display: flex; justify-content: space-between; gap: 24px; margin-top: 24px; }
        .meta-block { width: 48%; }
        .label { color: #6b7280; font-size: 9px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
        .value { font-weight: 700; font-size: 12px; }
        .muted { color: #6b7280; font-size: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 28px; }
        th { text-align: left; font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: #6b7280; border-bottom: 1px solid #d1d5db; padding: 8px 0; }
        td { padding: 12px 0; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        .right { text-align: right; }
        .total { margin-top: 18px; margin-left: auto; width: 260px; }
        .total-row { display: flex; justify-content: space-between; padding: 6px 0; }
        .total-row.grand { border-top: 2px solid #111827; margin-top: 6px; padding-top: 10px; font-size: 16px; font-weight: 800; }
        .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; background: #f3f4f6; }
        .notes { margin-top: 28px; padding: 12px 14px; background: #f9fafb; border-left: 3px solid #111827; font-size: 10px; color: #4b5563; }
        .footer { margin-top: 36px; border-top: 1px solid #e5e7eb; padding-top: 12px; color: #9ca3af; font-size: 8px; }
    </style>
</head>
<body>
<div class="page">
    <div class="top">
        <div class="brand">
            VENTRA
            <small>EVENT &amp; CREW OPERATING SYSTEM</small>
        </div>
        <div class="invoice-title">
            <h1>INVOICE</h1>
            <p>{{ $invoice->number }}</p>
            <p>Diterbitkan {{ $invoice->created_at?->format('d/m/Y') }}</p>
        </div>
    </div>

    <div class="meta">
        <div class="meta-block">
            <div class="label">Ditagihkan kepada</div>
            <div class="value">{{ $organization->name }}</div>
            <div class="muted">{{ data_get($invoice->meta, 'customer.email', '') }}</div>
            @if(data_get($invoice->meta, 'customer.phone'))
                <div class="muted">{{ data_get($invoice->meta, 'customer.phone') }}</div>
            @endif
        </div>
        <div class="meta-block right">
            <div class="label">Status</div>
            <div class="badge">{{ $invoice->status->label() }}</div>
            <div class="label" style="margin-top: 12px;">Jatuh tempo</div>
            <div class="value">{{ $invoice->due_date?->format('d/m/Y') }}</div>
            @if($invoice->paid_at)
                <div class="muted">Dibayar {{ $invoice->paid_at->format('d/m/Y') }}</div>
            @endif
        </div>
    </div>

    <table>
        <thead>
        <tr>
            <th>Deskripsi</th>
            <th class="right">Nominal</th>
        </tr>
        </thead>
        <tbody>
        <tr>
            <td>
                <strong>{{ $typeLabel }}</strong><br>
                <span class="muted">
                    @if($project)
                        Proyek: {{ $project->title }}
                    @else
                        Langganan Ventra
                    @endif
                </span>
            </td>
            <td class="right">Rp {{ number_format($invoice->amount, 0, ',', '.') }}</td>
        </tr>
        </tbody>
    </table>

    <div class="total">
        <div class="total-row">
            <span class="muted">Subtotal</span>
            <span>Rp {{ number_format($invoice->amount, 0, ',', '.') }}</span>
        </div>
        <div class="total-row grand">
            <span>Total</span>
            <span>Rp {{ number_format($invoice->amount, 0, ',', '.') }}</span>
        </div>
    </div>

    <div class="notes">
        <strong>Catatan pembayaran.</strong>
        Invoice ini adalah tagihan Ventra kepada EO untuk langganan atau fitur Ventra.
        Ventra tidak menampung dana klien. Pembayaran klien ke EO tetap dilakukan langsung ke rekening EO.
    </div>

    <div class="footer">
        Ventra · Event &amp; Crew Operating System · Invoice {{ $invoice->number }}
    </div>
</div>
</body>
</html>
