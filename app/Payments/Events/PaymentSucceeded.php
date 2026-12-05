<?php

declare(strict_types=1);

namespace App\Payments\Events;

use App\Payments\Models\PaymentTransaction;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class PaymentSucceeded
{
    use Dispatchable;
    use SerializesModels;

    public function __construct(
        public readonly PaymentTransaction $transaction,
    ) {}
}
