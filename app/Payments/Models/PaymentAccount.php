<?php

declare(strict_types=1);

namespace App\Payments\Models;

use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentAccountStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class PaymentAccount extends Model
{
    use HasUuids;

    protected $fillable = [
        'organization_id',
        'gateway',
        'external_account_id',
        'status',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'gateway' => GatewayName::class,
            'status' => PaymentAccountStatus::class,
            'meta' => 'array',
        ];
    }
}
