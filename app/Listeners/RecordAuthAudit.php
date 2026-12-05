<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Services\AuditLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\Registered;

final class RecordAuthAudit
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    public function login(Login $event): void
    {
        $this->audit->log('auth.login', null, ['guard' => $event->guard], $event->user);
    }

    public function logout(Logout $event): void
    {
        if ($event->user !== null) {
            $this->audit->log('auth.logout', null, ['guard' => $event->guard], $event->user);
        }
    }

    public function registered(Registered $event): void
    {
        $this->audit->log('auth.registered', null, ['guard' => $event->guard ?? 'web'], $event->user);
    }

    public function failed(Failed $event): void
    {
        $this->audit->log('auth.failed', null, [
            'guard' => $event->guard,
            'email' => $event->credentials['email'] ?? null,
        ], $event->user);
    }
}
