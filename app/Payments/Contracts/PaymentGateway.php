<?php

declare(strict_types=1);

namespace App\Payments\Contracts;

use App\Payments\Data\PaymentIntent;
use App\Payments\Data\WebhookEvent;
use App\Payments\Enums\GatewayName;
use App\Payments\Models\PaymentTransaction;
use Illuminate\Http\Request;

interface PaymentGateway
{
    public function name(): GatewayName;

    public function createPayment(PaymentTransaction $transaction): PaymentIntent;

    public function verifySignature(Request $request): bool;

    public function parseWebhook(Request $request): WebhookEvent;
}
