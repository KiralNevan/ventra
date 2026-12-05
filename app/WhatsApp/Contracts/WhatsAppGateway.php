<?php

declare(strict_types=1);

namespace App\WhatsApp\Contracts;

use App\Models\WhatsAppMessage;

interface WhatsAppGateway
{
    public function name(): string;

    public function send(WhatsAppMessage $message): ?string;
}
