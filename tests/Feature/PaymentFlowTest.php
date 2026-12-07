<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Payments\Enums\BillingInvoiceStatus;
use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentStatus;
use App\Payments\Enums\WebhookStatus;
use App\Payments\Events\PaymentSucceeded;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Jobs\SendPaymentReceipt;
use App\Payments\Models\BillingInvoice;
use App\Payments\Models\PaymentTransaction;
use App\Payments\Models\WebhookEvent;
use App\Payments\Services\PaymentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class PaymentFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_midtrans_snap_creates_payment_url(): void
    {
        config()->set('payments.midtrans.server_key', 'SB-Mid-server-test');

        Http::fake([
            'https://app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
                'token' => 'snap-token-123',
                'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v3/redirection/snap-token-123',
            ], 201),
        ]);

        $invoice = $this->invoice();
        $transaction = app(PaymentService::class)->createPayment($invoice, GatewayName::MIDTRANS);

        $this->assertSame(PaymentStatus::PENDING, $transaction->status);
        $this->assertSame(
            'https://app.sandbox.midtrans.com/snap/v3/redirection/snap-token-123',
            $transaction->payment_url,
        );
        $this->assertSame('snap-token-123', $transaction->gateway_reference);
        $this->assertNotNull($transaction->expires_at);

        Http::assertSent(function ($request) use ($transaction): bool {
            return $request->url() === 'https://app.sandbox.midtrans.com/snap/v1/transactions'
                && $request['transaction_details']['order_id'] === $transaction->external_id
                && $request['transaction_details']['gross_amount'] === 199000;
        });
    }

    public function test_manual_transfer_can_be_confirmed_once(): void
    {
        $invoice = $this->invoice();
        $service = app(PaymentService::class);

        $transaction = $service->createPayment($invoice, GatewayName::MANUAL);

        $this->assertSame(PaymentStatus::PENDING, $transaction->status);
        $this->assertSame('manual_transfer', $transaction->method);

        Event::fake([PaymentSucceeded::class]);
        Queue::fake();

        $service->confirmManually($transaction, 'BCA 5 Des');

        $this->assertSame(PaymentStatus::PAID, $transaction->fresh()->status);
        $this->assertSame(BillingInvoiceStatus::PAID, $invoice->fresh()->status);

        $service->confirmManually($transaction->fresh(), 'duplicate');

        Event::assertDispatchedTimes(PaymentSucceeded::class, 1);
        Queue::assertPushed(SendPaymentReceipt::class, 1);
    }

    public function test_expired_pending_transaction_is_replaced_instead_of_duplicated(): void
    {
        $invoice = $this->invoice();
        $service = app(PaymentService::class);

        $first = $service->createPayment($invoice, GatewayName::MANUAL);
        $first->forceFill(['expires_at' => now()->subMinute()])->save();

        $second = $service->createPayment($invoice, GatewayName::MANUAL);

        $this->assertNotSame($first->id, $second->id);
        $this->assertSame(PaymentStatus::EXPIRED, $first->fresh()->status);
        $this->assertSame(PaymentStatus::PENDING, $second->status);
    }

    public function test_midtrans_settlement_is_idempotent(): void
    {
        config()->set('payments.midtrans.server_key', 'SB-Mid-server-test');

        $invoice = $this->invoice();
        $transaction = $this->midtransTransaction($invoice, 'MID-TEST-001');
        $payload = $this->midtransPayload('MID-TEST-001', '199000.00');
        $request = Request::create('/api/webhooks/midtrans', 'POST', $payload);

        Event::fake([PaymentSucceeded::class]);
        Queue::fake();

        $service = app(PaymentService::class);
        $event = $service->handleWebhook(GatewayName::MIDTRANS, $request);

        $this->assertSame(WebhookStatus::PROCESSED, $event->status);
        $this->assertSame(PaymentStatus::PAID, $transaction->fresh()->status);
        $this->assertSame(BillingInvoiceStatus::PAID, $invoice->fresh()->status);
        $this->assertSame(1, WebhookEvent::count());

        $service->handleWebhook(GatewayName::MIDTRANS, $request);

        $this->assertSame(1, WebhookEvent::count());
        Event::assertDispatchedTimes(PaymentSucceeded::class, 1);
        Queue::assertPushed(SendPaymentReceipt::class, 1);
    }

    public function test_invalid_signature_is_rejected(): void
    {
        config()->set('payments.midtrans.server_key', 'SB-Mid-server-test');

        $invoice = $this->invoice();
        $this->midtransTransaction($invoice, 'MID-TEST-002');
        $payload = $this->midtransPayload('MID-TEST-002', '199000.00', 'wrong-signature');
        $request = Request::create('/api/webhooks/midtrans', 'POST', $payload);

        $this->expectException(PaymentException::class);
        $this->expectExceptionCode(403);

        app(PaymentService::class)->handleWebhook(GatewayName::MIDTRANS, $request);
    }

    public function test_webhook_route_returns_forbidden_for_missing_signature(): void
    {
        config()->set('payments.midtrans.server_key', 'SB-Mid-server-test');

        $this->postJson('/api/webhooks/midtrans', [])->assertForbidden();
    }

    private function invoice(): BillingInvoice
    {
        return BillingInvoice::create([
            'organization_id' => (string) Str::uuid(),
            'type' => BillingInvoice::TYPE_PRO_MONTHLY,
            'amount' => 199000,
            'due_date' => now()->addDays(7)->toDateString(),
        ]);
    }

    private function midtransTransaction(BillingInvoice $invoice, string $externalId): PaymentTransaction
    {
        return PaymentTransaction::create([
            'organization_id' => $invoice->organization_id,
            'payable_type' => $invoice->getMorphClass(),
            'payable_id' => $invoice->id,
            'gateway' => GatewayName::MIDTRANS,
            'external_id' => $externalId,
            'amount' => $invoice->amount,
            'status' => PaymentStatus::PENDING,
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function midtransPayload(
        string $orderId,
        string $grossAmount,
        ?string $signature = null,
    ): array {
        $payload = [
            'transaction_id' => 'trx-'.$orderId,
            'order_id' => $orderId,
            'transaction_status' => 'settlement',
            'status_code' => '200',
            'gross_amount' => $grossAmount,
            'fraud_status' => 'accept',
            'payment_type' => 'qris',
        ];

        $payload['signature_key'] = $signature ?? hash(
            'sha512',
            $payload['order_id'].$payload['status_code'].$payload['gross_amount'].'SB-Mid-server-test',
        );

        return $payload;
    }
}
