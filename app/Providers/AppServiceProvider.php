<?php

namespace App\Providers;

use App\Listeners\ApplyChangeRequestPayment;
use App\Payments\Events\PaymentSucceeded;
use App\Services\CurrentOrganization;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(CurrentOrganization::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Event::listen(PaymentSucceeded::class, ApplyChangeRequestPayment::class);
    }
}
