<?php

declare(strict_types=1);

namespace App\Payments\Data;

use Carbon\CarbonImmutable;

final readonly class PaymentIntent
{
    /**
     * @param  array<string, mixed>  $raw
     */
    public function __construct(
        public string $externalId,
        public ?string $paymentUrl = null,
        public ?string $qrString = null,
        public ?string $gatewayReference = null,
        public ?CarbonImmutable $expiresAt = null,
        public array $raw = [],
    ) {}
}
