<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Models\ChangeRequest;
use App\Models\PaymentTerm;
use App\Payments\Events\PaymentSucceeded;
use App\Services\BriefService;

final class ApplyChangeRequestPayment
{
    public function __construct(
        private readonly BriefService $briefs,
    ) {}

    public function handle(PaymentSucceeded $event): void
    {
        $payable = $event->transaction->payable;

        if (! $payable instanceof PaymentTerm) {
            return;
        }

        $changeRequest = ChangeRequest::query()
            ->where('payment_term_id', $payable->id)
            ->first();

        if ($changeRequest !== null) {
            $this->briefs->apply($changeRequest);
        }
    }
}
