<?php

declare(strict_types=1);

namespace App\Payments\Gateways;

use App\Payments\Contracts\PaymentGateway;
use App\Payments\Data\PaymentIntent;
use App\Payments\Data\WebhookEvent;
use App\Payments\Enums\GatewayName;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Models\PaymentTransaction;
use Illuminate\Http\Request;

final class ManualTransferGateway implements PaymentGateway
{
    public function name(): GatewayName
    {
        return GatewayName::MANUAL;
    }

    public function createPayment(PaymentTransaction $transaction): PaymentIntent
    {
        $expiryDays = max(1, (int) config('payments.manual.expiry_days', 3));

        return new PaymentIntent(
            externalId: $transaction->external_id,
            qrString: config('payments.manual.qr_string'),
            expiresAt: now()->addDays($expiryDays)->toImmutable(),
            raw: [
                'instructions' => (string) config(
                    'payments.manual.instructions',
                    'Transfer ke rekening EO lalu unggah bukti transfer.',
                ),
            ],
        );
    }

    public function verifySignature(Request $request): bool
    {
        // Transfer manual tidak punya webhook. Konfirmasi dilakukan admin
        // lewat PaymentService::confirmManually().
        return false;
    }

    public function parseWebhook(Request $request): WebhookEvent
    {
        throw new PaymentException('Transfer manual tidak memiliki webhook.');
    }
}
