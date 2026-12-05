<?php

declare(strict_types=1);

namespace App\WhatsApp\Gateways;

use App\Models\WhatsAppMessage;
use App\WhatsApp\Contracts\WhatsAppGateway;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class WablasWhatsAppGateway implements WhatsAppGateway
{
    public function name(): string
    {
        return 'wablas';
    }

    public function send(WhatsAppMessage $message): ?string
    {
        $token = trim((string) config('whatsapp.wablas.token'));

        if ($token === '') {
            throw new RuntimeException('WABLAS_TOKEN belum dikonfigurasi.');
        }

        $response = Http::withToken($token)
            ->asForm()
            ->timeout(20)
            ->post((string) config('whatsapp.wablas.url'), [
                'phone' => $message->recipient_phone,
                'message' => $message->message,
                'isGroup' => 'false',
            ]);

        if ($response->failed()) {
            throw new RuntimeException('Wablas gagal: '.$response->body());
        }

        $data = $response->json();

        if (! is_array($data) || (($data['status'] ?? 200) >= 400)) {
            throw new RuntimeException('Wablas menolak pesan: '.$response->body());
        }

        return isset($data['data']['messages'][0]['id'])
            ? (string) $data['data']['messages'][0]['id']
            : null;
    }
}
