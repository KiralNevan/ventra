<?php

declare(strict_types=1);

namespace App\Payments\Services;

use App\Payments\Contracts\PaymentGateway;
use App\Payments\Enums\GatewayName;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Gateways\ManualTransferGateway;
use App\Payments\Gateways\MidtransGateway;

final class PaymentManager
{
    public function __construct(
        private readonly MidtransGateway $midtrans,
        private readonly ManualTransferGateway $manual,
    ) {}

    public function driver(GatewayName $gateway): PaymentGateway
    {
        return match ($gateway) {
            GatewayName::MIDTRANS => $this->midtrans,
            GatewayName::MANUAL => $this->manual,
            GatewayName::XENDIT => throw new PaymentException(
                'Driver Xendit belum diimplementasikan. Gunakan manual untuk pilot.',
            ),
        };
    }
}
