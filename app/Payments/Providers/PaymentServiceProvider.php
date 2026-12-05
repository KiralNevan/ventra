<?php

declare(strict_types=1);

namespace App\Payments\Providers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class PaymentServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(
            __DIR__.'/../../../config/payments.php',
            'payments',
        );
    }

    public function boot(): void
    {
        $this->publishes([
            __DIR__.'/../../../config/payments.php' => config_path('payments.php'),
        ], 'payments-config');

        Route::middleware('api')
            ->prefix('api')
            ->group(__DIR__.'/../../../routes/payments.php');
    }
}
