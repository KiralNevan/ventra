<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Versi dokumen
    |--------------------------------------------------------------------------
    |
    | Naikkan versi ini setiap kali Syarat/Kebijakan berubah. Versi yang
    | disetujui pengguna disimpan di users.terms_version.
    |
    */

    'version' => env('LEGAL_VERSION', '2026-12-08'),

    'company_name' => env('LEGAL_COMPANY_NAME', 'Ravlo'),

    'contact_email' => env('LEGAL_CONTACT_EMAIL', 'hello@ravlo.id'),

    'documents' => [
        'terms' => [
            'title' => 'Syarat dan Ketentuan',
            'updated_at' => '8 Desember 2026',
            'path' => resource_path('legal/terms.md'),
        ],
        'privacy' => [
            'title' => 'Kebijakan Privasi',
            'updated_at' => '8 Desember 2026',
            'path' => resource_path('legal/privacy.md'),
        ],
    ],
];
