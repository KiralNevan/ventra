<?php

declare(strict_types=1);

return [
    'driver' => env('WHATSAPP_DRIVER', 'log'),

    'fonnte' => [
        'token' => env('FONNTE_TOKEN'),
        'url' => env('FONNTE_URL', 'https://api.fonnte.com/send'),
    ],

    'wablas' => [
        'token' => env('WABLAS_TOKEN'),
        'secret' => env('WABLAS_SECRET'),
        'url' => env('WABLAS_URL', 'https://solo.wablas.com/api/send-message'),
    ],

    'templates' => [
        'portal_link' => [
            'label' => 'Link portal klien',
            'body' => "Halo {name}, berikut link portal acara {project}:\n{link}\n\nSalam,\n{organization}",
        ],
        'rundown_link' => [
            'label' => 'Link rundown vendor',
            'body' => "Halo {name}, rundown terbaru acara {project} bisa dibuka di:\n{link}\n\nSalam,\n{organization}",
        ],
        'event_reminder' => [
            'label' => 'Pengingat hari-H',
            'body' => "Halo {name}, acara {project} akan berlangsung pada {event_date}. Link portal: {link}\n\nSalam,\n{organization}",
        ],
        'payment_reminder' => [
            'label' => 'Pengingat pembayaran',
            'body' => "Halo {name}, termin {label} untuk acara {project} sebesar {amount} jatuh tempo {due_date}. Link portal: {link}\n\nSalam,\n{organization}",
        ],
        'custom' => [
            'label' => 'Pesan bebas',
            'body' => '',
        ],
    ],

    'reminders' => [
        'enabled' => (bool) env('WHATSAPP_REMINDERS_ENABLED', true),
        'h7' => 7,
        'h1' => 1,
        'payment_days_before_due' => 3,
    ],
];
