<?php

declare(strict_types=1);

namespace App\Payments\Models;

use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class PaymentTransaction extends Model
{
    use HasUuids;

    protected $fillable = [
        'organization_id',
        'payable_type',
        'payable_id',
        'gateway',
        'external_id',
        'method',
        'amount',
        'status',
        'gateway_reference',
        'payment_url',
        'qr_string',
        'expires_at',
        'paid_at',
        'raw_response',
    ];

    protected function casts(): array
    {
        return [
            'gateway' => GatewayName::class,
            'amount' => 'integer',
            'status' => PaymentStatus::class,
            'expires_at' => 'immutable_datetime',
            'paid_at' => 'immutable_datetime',
            'raw_response' => 'array',
        ];
    }

    public function payable(): MorphTo
    {
        return $this->morphTo();
    }

    public function isPending(): bool
    {
        return $this->status === PaymentStatus::PENDING;
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isPaid(): bool
    {
        return $this->status === PaymentStatus::PAID;
    }
}
