<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use Illuminate\Support\Str;

final class RealtimeTokenService
{
    public function token(EventProject $project): string
    {
        $payload = json_encode([
            'project_id' => $project->id,
            'exp' => now()->addMinutes((int) config('realtime.rust.token_ttl', 15))->timestamp,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        $secret = (string) config('realtime.rust.secret');

        if ($secret === '') {
            throw new \RuntimeException('REALTIME_SECRET belum dikonfigurasi.');
        }

        $encodedPayload = $this->base64UrlEncode((string) $payload);
        $signature = hash_hmac('sha256', $encodedPayload, $secret, true);

        return $encodedPayload.'.'.$this->base64UrlEncode($signature);
    }

    public function streamUrl(EventProject $project): string
    {
        $base = rtrim((string) config('realtime.rust.url', 'http://127.0.0.1:8081'), '/');

        return $base.'/stream/'.rawurlencode($project->id).'?token='.rawurlencode($this->token($project));
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(Str::replace(['+', '/'], ['-', '_'], base64_encode($value)), '=');
    }
}
