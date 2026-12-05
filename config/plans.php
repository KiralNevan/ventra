<?php

declare(strict_types=1);

return [
    'manual_instructions' => env(
        'BILLING_MANUAL_INSTRUCTIONS',
        'Transfer ke rekening Ventra, lalu konfirmasi pembayaran ke admin Ventra.',
    ),

    'tiers' => [
        'STARTER' => [
            'label' => 'Starter',
            'active_project_limit' => 1,
            'white_label' => false,
        ],
        'PRO' => [
            'label' => 'Pro',
            'active_project_limit' => null,
            'white_label' => true,
        ],
    ],

    'plans' => [
        'PRO_MONTHLY' => [
            'label' => 'Pro Bulanan',
            'amount' => 199_000,
            'type' => 'PRO_MONTHLY',
            'duration_days' => 30,
            'description' => 'Proyek aktif tanpa batas, white-label logo, dan prioritas support.',
            'highlight' => true,
        ],
        'PRO_ANNUAL' => [
            'label' => 'Pro Tahunan',
            'amount' => 1_990_000,
            'type' => 'PRO_ANNUAL',
            'duration_days' => 365,
            'description' => 'Semua fitur Pro selama satu tahun. Lebih hemat dua bulan.',
            'highlight' => false,
        ],
        'PAY_PER_EVENT' => [
            'label' => 'Pay-Per-Event',
            'amount' => 59_000,
            'type' => 'PAY_PER_EVENT',
            'duration_days' => null,
            'description' => 'Aktifkan satu acara tambahan tanpa langganan bulanan.',
            'highlight' => false,
        ],
    ],
];
