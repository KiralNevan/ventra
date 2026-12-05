<?php

declare(strict_types=1);

namespace App\Payments\Data;

use App\Payments\Enums\PaymentStatus;

final readonly class WebhookEvent
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public string $eventId,
        public string $externalId,
        public PaymentStatus $status,
        public int $amount,
        public ?string $eventType = null,
        public ?string $gatewayReference = null,
        public array $payload = [],
    ) {}
}
