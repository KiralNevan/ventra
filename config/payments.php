<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Default Gateway
    |--------------------------------------------------------------------------
    |
    | Gateway yang dipakai kalau kode tidak menyebutkan driver secara eksplisit.
    | Nilai yang tersedia: midtrans, manual, xendit.
    |
    */

    'default' => env('PAYMENT_GATEWAY', 'midtrans'),

    /*
    |--------------------------------------------------------------------------
    | Midtrans
    |--------------------------------------------------------------------------
    |
    | Snap dipakai untuk invoice Ventra ke EO. Jangan memakai akun Midtrans
    | Ventra untuk menampung dana klien ke EO.
    |
    */

    'midtrans' => [
        'server_key' => env('MIDTRANS_SERVER_KEY'),
        'client_key' => env('MIDTRANS_CLIENT_KEY'),
        'is_production' => (bool) env('MIDTRANS_IS_PRODUCTION', false),
        'snap_base_url' => env(
            'MIDTRANS_SNAP_BASE_URL',
            'https://app.sandbox.midtrans.com',
        ),
        'finish_url' => env('MIDTRANS_FINISH_URL'),
        'expiry_hours' => (int) env('MIDTRANS_EXPIRY_HOURS', 24),
        'enabled_payments' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('MIDTRANS_ENABLED_PAYMENTS', '')),
        ))),
    ],

    /*
    |--------------------------------------------------------------------------
    | Manual Transfer
    |--------------------------------------------------------------------------
    |
    | Dipakai untuk pilot 5 EO. Admin memverifikasi bukti transfer lalu
    | memanggil PaymentService::confirmManually().
    |
    */

    'manual' => [
        'instructions' => env(
            'MANUAL_PAYMENT_INSTRUCTIONS',
            'Transfer ke rekening EO, lalu unggah bukti transfer di portal.',
        ),
        'qr_string' => env('MANUAL_PAYMENT_QR_STRING'),
        'expiry_days' => (int) env('MANUAL_PAYMENT_EXPIRY_DAYS', 3),
    ],

    /*
    |--------------------------------------------------------------------------
    | Xendit (placeholder)
    |--------------------------------------------------------------------------
    |
    | Driver belum diimplementasikan. Disiapkan untuk fase sub-account +
    | split payment, supaya dana klien masuk langsung ke EO.
    |
    */

    'xendit' => [
        'secret_key' => env('XENDIT_SECRET_KEY'),
        'callback_token' => env('XENDIT_CALLBACK_TOKEN'),
        'is_production' => (bool) env('XENDIT_IS_PRODUCTION', false),
        'base_url' => env('XENDIT_BASE_URL', 'https://api.xendit.co'),
    ],
];
