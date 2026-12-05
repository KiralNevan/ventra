<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Payments\Events\PaymentSucceeded;
use App\Payments\Models\BillingInvoice;
use App\Services\AuditLogger;
use App\Services\PlanService;

final class ActivateBillingPlan
{
    public function __construct(
        private readonly PlanService $plans,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(PaymentSucceeded $event): void
    {
        $payable = $event->transaction->payable;

        if (! $payable instanceof BillingInvoice || ! $payable->isPaid()) {
            return;
        }

        $this->plans->applyInvoice($payable);

        $this->audit->log(
            $payable->type === BillingInvoice::TYPE_PAY_PER_EVENT ? 'billing.ppe_paid' : 'billing.plan_activated',
            $payable,
            ['amount' => $payable->amount, 'type' => $payable->type],
            null,
            $payable->organization_id,
        );
    }
}
