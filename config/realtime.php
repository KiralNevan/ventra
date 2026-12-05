<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Realtime driver
    |--------------------------------------------------------------------------
    |
    | "polling" keeps the 5-second snapshot polling used by the pilot.
    | "sse" enables the Laravel SSE fallback. The Rust gateway is intended
    | to replace this fallback at scale while preserving the same event shape.
    |
    */

    'driver' => env('REALTIME_DRIVER', 'polling'),

    'sse' => [
        'max_seconds' => (int) env('SSE_MAX_SECONDS', 25),
        'poll_seconds' => (int) env('SSE_POLL_SECONDS', 2),
        'heartbeat_seconds' => (int) env('SSE_HEARTBEAT_SECONDS', 10),
    ],

    'rust' => [
        'enabled' => (bool) env('REALTIME_RUST_ENABLED', false),
        'url' => env('REALTIME_RUST_URL', 'http://127.0.0.1:8081'),
        'secret' => env('REALTIME_SECRET', 'dev-realtime-secret'),
        'token_ttl' => (int) env('REALTIME_TOKEN_TTL', 15),
    ],
];
