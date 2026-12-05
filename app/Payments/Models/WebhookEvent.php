<?php

declare(strict_types=1);

namespace App\Payments\Models;

use App\Payments\Enums\GatewayName;
use App\Payments\Enums\WebhookStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class WebhookEvent extends Model
{
    use HasUuids;

    protected $fillable = [
        'gateway',
        'event_id',
        'event_type',
        'status',
        'signature_valid',
        'payload',
        'error_message',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'gateway' => GatewayName::class,
            'status' => WebhookStatus::class,
            'signature_valid' => 'boolean',
            'payload' => 'array',
            'processed_at' => 'immutable_datetime',
        ];
    }

    public function markProcessed(): void
    {
        $this->forceFill([
            'status' => WebhookStatus::PROCESSED,
            'processed_at' => now(),
            'error_message' => null,
        ])->save();
    }

    public function markFailed(string $message): void
    {
        $this->forceFill([
            'status' => WebhookStatus::FAILED,
            'processed_at' => now(),
            'error_message' => $message,
        ])->save();
    }

    public function markIgnored(string $message): void
    {
        $this->forceFill([
            'status' => WebhookStatus::IGNORED,
            'processed_at' => now(),
            'error_message' => $message,
        ])->save();
    }
}
