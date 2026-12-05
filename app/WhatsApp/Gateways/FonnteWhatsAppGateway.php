<?php

declare(strict_types=1);

namespace App\WhatsApp\Gateways;

use App\Models\WhatsAppMessage;
use App\WhatsApp\Contracts\WhatsAppGateway;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class FonnteWhatsAppGateway implements WhatsAppGateway
{
    public function name(): string
    {
        return 'fonnte';
    }

    public function send(WhatsAppMessage $message): ?string
    {
        $token = trim((string) config('whatsapp.fonnte.token'));

        if ($token === '') {
            throw new RuntimeException('FONNTE_TOKEN belum dikonfigurasi.');
        }

        $response = Http::withHeaders(['Authorization' => $token])
            ->asForm()
            ->timeout(20)
            ->post((string) config('whatsapp.fonnte.url'), [
                'target' => $message->recipient_phone,
                'message' => $message->message,
                'countryCode' => '62',
            ]);

        if ($response->failed()) {
            throw new RuntimeException('Fonnte gagal: '.$response->body());
        }

        $data = $response->json();

        if (! is_array($data) || ($data['status'] ?? false) === false) {
            throw new RuntimeException('Fonnte menolak pesan: '.$response->body());
        }

        return isset($data['id']) ? (string) (is_array($data['id']) ? ($data['id'][0] ?? '') : $data['id']) : null;
    }
}
