<?php

declare(strict_types=1);

namespace App\Payments\Concerns;

use App\Payments\Models\PaymentTransaction;
use Illuminate\Database\Eloquent\Relations\MorphMany;

trait HasPayments
{
    public function payments(): MorphMany
    {
        return $this->morphMany(PaymentTransaction::class, 'payable');
    }

    public function latestPayment(): ?PaymentTransaction
    {
        return $this->payments()->latest()->first();
    }
}
