<?php

declare(strict_types=1);

namespace App\Payments\Jobs;

use App\Payments\Models\PaymentTransaction;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

final class SendPaymentReceipt implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 3;

    public function __construct(
        public readonly PaymentTransaction $transaction,
    ) {}

    public function handle(): void
    {
        // TODO: sambungkan ke provider WhatsApp (Meta Cloud API / BSP).
        // Job ini sengaja dibuat idempotent-safe: kalau di-retry, cek dulu
        // apakah kuitansi untuk external_id ini sudah pernah terkirim.
        logger()->info('Payment receipt queued', [
            'transaction_id' => $this->transaction->id,
            'external_id' => $this->transaction->external_id,
            'amount' => $this->transaction->amount,
            'payable_type' => $this->transaction->payable_type,
            'payable_id' => $this->transaction->payable_id,
        ]);
    }
}
