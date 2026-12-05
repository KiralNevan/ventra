<?php

declare(strict_types=1);

namespace App\WhatsApp;

use App\WhatsApp\Contracts\WhatsAppGateway;
use App\WhatsApp\Gateways\FonnteWhatsAppGateway;
use App\WhatsApp\Gateways\LogWhatsAppGateway;
use App\WhatsApp\Gateways\WablasWhatsAppGateway;
use RuntimeException;

final class WhatsAppManager
{
    public function __construct(
        private readonly LogWhatsAppGateway $log,
        private readonly FonnteWhatsAppGateway $fonnte,
        private readonly WablasWhatsAppGateway $wablas,
    ) {}

    public function driver(?string $name = null): WhatsAppGateway
    {
        $name ??= (string) config('whatsapp.driver', 'log');

        return match ($name) {
            'log' => $this->log,
            'fonnte' => $this->fonnte,
            'wablas' => $this->wablas,
            default => throw new RuntimeException("Driver WhatsApp [{$name}] tidak dikenal."),
        };
    }
}
