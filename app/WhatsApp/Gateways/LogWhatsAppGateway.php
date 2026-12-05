<?php

declare(strict_types=1);

namespace App\WhatsApp\Gateways;

use App\Models\WhatsAppMessage;
use App\WhatsApp\Contracts\WhatsAppGateway;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

final class LogWhatsAppGateway implements WhatsAppGateway
{
    public function name(): string
    {
        return 'log';
    }

    public function send(WhatsAppMessage $message): ?string
    {
        Log::info('whatsapp.outbox', [
            'to' => $message->recipient_phone,
            'template' => $message->template_key,
            'message' => $message->message,
        ]);

        return 'log-'.Str::ulid();
    }
}
