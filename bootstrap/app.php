<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RecordAuditTrail;
use App\Http\Middleware\ResolveCurrentOrganization;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Routing\Middleware\SubstituteBindings;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(append: [
            ResolveCurrentOrganization::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            SecurityHeaders::class,
            RecordAuditTrail::class,
        ]);

        // Resolve tenant sebelum route model binding agar proyek organisasi
        // lain tidak ditemukan (404), bukan lolos ke policy (403).
        $middleware->prependToPriorityList(
            SubstituteBindings::class,
            ResolveCurrentOrganization::class,
        );
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
