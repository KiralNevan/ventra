<?php

namespace App\Providers;

use App\Listeners\ActivateBillingPlan;
use App\Listeners\ApplyChangeRequestPayment;
use App\Listeners\RecordAuthAudit;
use App\Payments\Events\PaymentSucceeded;
use App\Services\CurrentOrganization;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\Registered;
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
        if ($this->app->environment('production')) {
            if (config('app.debug')) {
                throw new \RuntimeException('APP_DEBUG harus false di production.');
            }

            if (! config('session.secure')) {
                throw new \RuntimeException('SESSION_SECURE_COOKIE harus true di production.');
            }
        }

        Event::listen(PaymentSucceeded::class, ApplyChangeRequestPayment::class);
        Event::listen(PaymentSucceeded::class, ActivateBillingPlan::class);

        Event::listen(Login::class, [RecordAuthAudit::class, 'login']);
        Event::listen(Logout::class, [RecordAuthAudit::class, 'logout']);
        Event::listen(Registered::class, [RecordAuthAudit::class, 'registered']);
        Event::listen(Failed::class, [RecordAuthAudit::class, 'failed']);
    }
}
