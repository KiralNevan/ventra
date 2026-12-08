<?php

declare(strict_types=1);

namespace App\Payments\Services;

use App\Payments\Contracts\Payable;
use App\Payments\Data\WebhookEvent as WebhookEventData;
use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentStatus;
use App\Payments\Enums\WebhookStatus;
use App\Payments\Events\PaymentSucceeded;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Jobs\SendPaymentReceipt;
use App\Payments\Models\PaymentTransaction;
use App\Payments\Models\WebhookEvent;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class PaymentService
{
    public function __construct(
        private readonly PaymentManager $manager,
    ) {}

    public function createPayment(
        Payable $payable,
        ?GatewayName $gateway = null,
    ): PaymentTransaction {
        $gateway ??= $this->defaultGateway();

        if (! $payable->paymentIsPayable()) {
            throw new PaymentException('Dokumen ini tidak sedang dalam status bisa dibayar.');
        }

        $existing = PaymentTransaction::query()
            ->where('payable_type', $payable->getMorphClass())
            ->where('payable_id', $payable->getKey())
            ->where('gateway', $gateway->value)
            ->where('status', PaymentStatus::PENDING->value)
            ->where(static function ($query): void {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->latest()
            ->first();

        // Pakai ulang transaksi pending yang sudah punya URL/QR. Kalau belum
        // punya (misalnya request gateway sebelumnya gagal), coba lagi dengan
        // external_id yang sama.
        if ($existing !== null
            && ($existing->payment_url !== null
                || $existing->qr_string !== null
                || $gateway === GatewayName::MANUAL)) {
            return $existing;
        }

        $transaction = $existing;

        if ($transaction === null) {
            $this->expireStalePending($payable, $gateway);

            try {
                // Bungkus dalam transaksi (savepoint bila sudah ada transaksi
                // luar) supaya unique violation di PostgreSQL tidak membuat
                // transaksi luar ikut abort.
                $transaction = DB::transaction(fn (): PaymentTransaction => PaymentTransaction::create([
                    'organization_id' => $payable->paymentOrganizationId(),
                    'payable_type' => $payable->getMorphClass(),
                    'payable_id' => $payable->getKey(),
                    'gateway' => $gateway,
                    'external_id' => $this->externalId($gateway),
                    'method' => $gateway === GatewayName::MANUAL ? 'manual_transfer' : null,
                    'amount' => $payable->paymentAmount(),
                    'status' => PaymentStatus::PENDING,
                ]));
            } catch (UniqueConstraintViolationException) {
                // Request lain menang balapan dan sudah membuat transaksi
                // pending. Pakai transaksi itu agar tidak ada double charge.
                return PaymentTransaction::query()
                    ->where('payable_type', $payable->getMorphClass())
                    ->where('payable_id', $payable->getKey())
                    ->where('gateway', $gateway->value)
                    ->where('status', PaymentStatus::PENDING->value)
                    ->latest()
                    ->firstOrFail();
            }
        }

        try {
            $intent = $this->manager->driver($gateway)->createPayment($transaction);
        } catch (\Throwable $exception) {
            $transaction->forceFill([
                'status' => PaymentStatus::FAILED,
                'raw_response' => ['error' => $exception->getMessage()],
            ])->save();

            throw $exception;
        }

        $transaction->forceFill([
            'payment_url' => $intent->paymentUrl,
            'qr_string' => $intent->qrString,
            'gateway_reference' => $intent->gatewayReference,
            'expires_at' => $intent->expiresAt,
            'raw_response' => $intent->raw,
        ])->save();

        return $transaction->refresh();
    }

    public function handleWebhook(GatewayName $gatewayName, Request $request): WebhookEvent
    {
        $gateway = $this->manager->driver($gatewayName);

        if (! $gateway->verifySignature($request)) {
            throw new PaymentException('Signature webhook tidak valid.', 403);
        }

        $data = $gateway->parseWebhook($request);
        $event = $this->storeWebhookEvent($gatewayName, $data);

        if ($event->status === WebhookStatus::PROCESSED) {
            return $event;
        }

        $event->forceFill([
            'event_type' => $data->eventType,
            'signature_valid' => true,
            'payload' => $data->payload,
        ])->save();

        $transaction = PaymentTransaction::query()
            ->where('gateway', $gatewayName->value)
            ->where('external_id', $data->externalId)
            ->first();

        if ($transaction === null) {
            $event->markIgnored("Transaksi {$data->externalId} tidak ditemukan.");

            return $event;
        }

        $becamePaid = false;

        try {
            DB::transaction(function () use ($transaction, $data, $event, &$becamePaid): void {
                /** @var PaymentTransaction $locked */
                $locked = PaymentTransaction::query()
                    ->whereKey($transaction->getKey())
                    ->lockForUpdate()
                    ->firstOrFail();

                // Duplikat settlement/pending setelah PAID tidak perlu diproses,
                // kecuali refund yang memang mengubah status.
                if ($locked->isPaid() && $data->status !== PaymentStatus::REFUNDED) {
                    $event->markProcessed();

                    return;
                }

                // Jangan membuka kembali transaksi yang sudah final hanya karena
                // webhook lama datang terlambat (out-of-order delivery).
                if ($locked->status === PaymentStatus::REFUNDED) {
                    $event->markProcessed();

                    return;
                }

                if ($data->status === PaymentStatus::PENDING
                    && in_array($locked->status, [
                        PaymentStatus::EXPIRED,
                        PaymentStatus::FAILED,
                        PaymentStatus::CANCELLED,
                    ], true)) {
                    $event->markProcessed();

                    return;
                }

                if ($data->amount !== (int) $locked->amount) {
                    throw new PaymentException(sprintf(
                        'Nominal webhook (%d) tidak cocok dengan transaksi (%d).',
                        $data->amount,
                        $locked->amount,
                    ));
                }

                $payable = $locked->payable;

                if (! $payable instanceof Payable) {
                    throw new PaymentException('Payable untuk transaksi ini tidak ditemukan.');
                }

                $locked->forceFill([
                    'status' => $data->status,
                    'method' => $locked->method ?? ($data->payload['payment_type'] ?? null),
                    'gateway_reference' => $data->gatewayReference ?? $locked->gateway_reference,
                    'paid_at' => $data->status === PaymentStatus::PAID
                        ? ($locked->paid_at ?? now())
                        : $locked->paid_at,
                    'raw_response' => array_merge(
                        $locked->raw_response ?? [],
                        ['webhook' => $data->payload],
                    ),
                ])->save();

                if ($data->status === PaymentStatus::PAID) {
                    $payable->markPaid($locked);
                    $becamePaid = true;
                }

                $event->markProcessed();
            });
        } catch (\Throwable $exception) {
            $event->markFailed($exception->getMessage());

            throw $exception;
        }

        if ($becamePaid) {
            $this->dispatchPaymentSucceeded($transaction);
        }

        return $event->refresh();
    }

    public function confirmManually(
        PaymentTransaction $transaction,
        ?string $note = null,
    ): PaymentTransaction {
        if ($transaction->gateway !== GatewayName::MANUAL) {
            throw new PaymentException('Hanya transaksi manual yang bisa dikonfirmasi manual.');
        }

        if ($transaction->isPaid()) {
            return $transaction;
        }

        $becamePaid = false;

        DB::transaction(function () use ($transaction, $note, &$becamePaid): void {
            /** @var PaymentTransaction $locked */
            $locked = PaymentTransaction::query()
                ->whereKey($transaction->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->isPaid()) {
                return;
            }

            $payable = $locked->payable;

            if (! $payable instanceof Payable) {
                throw new PaymentException('Payable untuk transaksi ini tidak ditemukan.');
            }

            $locked->forceFill([
                'status' => PaymentStatus::PAID,
                'paid_at' => now(),
                'raw_response' => array_merge(
                    $locked->raw_response ?? [],
                    ['manual_note' => $note],
                ),
            ])->save();

            $payable->markPaid($locked);
            $becamePaid = true;
        });

        if ($becamePaid) {
            $this->dispatchPaymentSucceeded($transaction);
        }

        return $transaction->refresh();
    }

    private function storeWebhookEvent(GatewayName $gateway, WebhookEventData $data): WebhookEvent
    {
        try {
            // Savepoint: di PostgreSQL constraint violation meng-abort seluruh
            // transaksi, sehingga query fallback di bawah akan gagal tanpa ini.
            return DB::transaction(fn (): WebhookEvent => WebhookEvent::create([
                'gateway' => $gateway,
                'event_id' => $data->eventId,
                'event_type' => $data->eventType,
                'status' => WebhookStatus::RECEIVED,
                'signature_valid' => true,
                'payload' => $data->payload,
            ]));
        } catch (UniqueConstraintViolationException) {
            return WebhookEvent::query()
                ->where('gateway', $gateway->value)
                ->where('event_id', $data->eventId)
                ->firstOrFail();
        }
    }

    private function dispatchPaymentSucceeded(PaymentTransaction $transaction): void
    {
        $fresh = $transaction->fresh();

        if ($fresh === null) {
            return;
        }

        // Pembayaran sudah tercatat. Jangan gagalkan webhook hanya karena
        // listener/queue bermasalah; kirim ke error tracker untuk ditindak.
        try {
            SendPaymentReceipt::dispatch($fresh);
        } catch (\Throwable $exception) {
            report($exception);
        }

        try {
            event(new PaymentSucceeded($fresh));
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    /**
     * Tandai transaksi pending yang sudah lewat masa berlaku agar tidak
     * menghalangi pembuatan transaksi baru oleh unique index parsial.
     */
    private function expireStalePending(Payable $payable, GatewayName $gateway): void
    {
        PaymentTransaction::query()
            ->where('payable_type', $payable->getMorphClass())
            ->where('payable_id', $payable->getKey())
            ->where('gateway', $gateway->value)
            ->where('status', PaymentStatus::PENDING->value)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->update(['status' => PaymentStatus::EXPIRED->value]);
    }

    private function defaultGateway(): GatewayName
    {
        $configured = (string) config('payments.default', GatewayName::MIDTRANS->value);

        return GatewayName::tryFrom($configured) ?? GatewayName::MIDTRANS;
    }

    private function externalId(GatewayName $gateway): string
    {
        $prefix = match ($gateway) {
            GatewayName::MIDTRANS => 'MID',
            GatewayName::MANUAL => 'MAN',
            GatewayName::XENDIT => 'XND',
        };

        return $prefix.'-'.Str::ulid();
    }
}
