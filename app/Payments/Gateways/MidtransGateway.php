<?php

declare(strict_types=1);

namespace App\Payments\Gateways;

use App\Payments\Contracts\Payable;
use App\Payments\Contracts\PaymentGateway;
use App\Payments\Data\PaymentIntent;
use App\Payments\Data\WebhookEvent;
use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentStatus;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Models\PaymentTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

final class MidtransGateway implements PaymentGateway
{
    public function name(): GatewayName
    {
        return GatewayName::MIDTRANS;
    }

    public function createPayment(PaymentTransaction $transaction): PaymentIntent
    {
        $payable = $transaction->payable;

        if (! $payable instanceof Payable) {
            throw new PaymentException('Payable tidak ditemukan untuk transaksi ini.');
        }

        $serverKey = trim((string) config('payments.midtrans.server_key'));

        if ($serverKey === '') {
            throw new PaymentException('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $expiryHours = max(1, (int) config('payments.midtrans.expiry_hours', 24));
        $customer = $payable->paymentCustomer();

        $payload = [
            'transaction_details' => [
                'order_id' => $transaction->external_id,
                'gross_amount' => $transaction->amount,
            ],
            'item_details' => [[
                'id' => (string) $transaction->payable_id,
                'price' => $transaction->amount,
                'quantity' => 1,
                'name' => Str::limit($payable->paymentDescription(), 50, ''),
            ]],
            'expiry' => [
                'start_time' => now()->format('Y-m-d H:i:s O'),
                'unit' => 'hours',
                'duration' => $expiryHours,
            ],
        ];

        if ($customer !== []) {
            $payload['customer_details'] = $customer;
        }

        $finishUrl = config('payments.midtrans.finish_url');

        if (is_string($finishUrl) && $finishUrl !== '') {
            $payload['callbacks'] = ['finish' => $finishUrl];
        }

        $enabledPayments = config('payments.midtrans.enabled_payments');

        if (is_array($enabledPayments) && $enabledPayments !== []) {
            $payload['enabled_payments'] = $enabledPayments;
        }

        $response = Http::withBasicAuth($serverKey, '')
            ->asJson()
            ->acceptJson()
            ->timeout(20)
            ->post($this->baseUrl().'/snap/v1/transactions', $payload);

        if ($response->failed()) {
            throw new PaymentException(
                'Midtrans gagal membuat transaksi: '.Str::limit($response->body(), 500),
            );
        }

        $data = $response->json();

        if (! is_array($data)) {
            throw new PaymentException('Respons Midtrans tidak valid.');
        }

        return new PaymentIntent(
            externalId: $transaction->external_id,
            paymentUrl: isset($data['redirect_url']) ? (string) $data['redirect_url'] : null,
            gatewayReference: isset($data['token']) ? (string) $data['token'] : null,
            expiresAt: now()->addHours($expiryHours)->toImmutable(),
            raw: $data,
        );
    }

    public function verifySignature(Request $request): bool
    {
        $serverKey = trim((string) config('payments.midtrans.server_key'));

        if ($serverKey === '') {
            return false;
        }

        $orderId = (string) $request->input('order_id', '');
        $statusCode = (string) $request->input('status_code', '');
        $grossAmount = (string) $request->input('gross_amount', '');
        $signature = (string) $request->input('signature_key', '');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signature === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signature);
    }

    public function parseWebhook(Request $request): WebhookEvent
    {
        $payload = $request->all();

        foreach (['order_id', 'transaction_status', 'status_code', 'gross_amount'] as $field) {
            if (! isset($payload[$field]) || $payload[$field] === '') {
                throw new PaymentException("Field Midtrans '{$field}' tidak ditemukan.");
            }
        }

        $transactionStatus = (string) $payload['transaction_status'];
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');
        $transactionId = (string) ($payload['transaction_id'] ?? $payload['order_id']);

        return new WebhookEvent(
            eventId: hash('sha256', implode('|', [
                $transactionId,
                $transactionStatus,
                (string) $payload['status_code'],
                (string) $payload['gross_amount'],
                (string) ($payload['settlement_time'] ?? ''),
            ])),
            externalId: (string) $payload['order_id'],
            status: $this->mapStatus($transactionStatus, $fraudStatus),
            amount: (int) $payload['gross_amount'],
            eventType: $transactionStatus,
            gatewayReference: $transactionId,
            payload: $payload,
        );
    }

    private function mapStatus(string $transactionStatus, string $fraudStatus): PaymentStatus
    {
        return match ($transactionStatus) {
            'capture' => $fraudStatus === 'accept' ? PaymentStatus::PAID : PaymentStatus::PENDING,
            'settlement' => PaymentStatus::PAID,
            'pending' => PaymentStatus::PENDING,
            'deny' => PaymentStatus::FAILED,
            'cancel' => PaymentStatus::CANCELLED,
            'expire' => PaymentStatus::EXPIRED,
            'refund', 'partial_refund' => PaymentStatus::REFUNDED,
            'chargeback', 'partial_chargeback' => PaymentStatus::REFUNDED,
            default => PaymentStatus::PENDING,
        };
    }

    private function baseUrl(): string
    {
        $configured = trim((string) config('payments.midtrans.snap_base_url'));

        if ($configured !== '') {
            return rtrim($configured, '/');
        }

        return config('payments.midtrans.is_production')
            ? 'https://app.midtrans.com'
            : 'https://app.sandbox.midtrans.com';
    }
}
