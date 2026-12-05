<?php

declare(strict_types=1);

namespace App\Payments\Enums;

enum BillingInvoiceStatus: string
{
    case DRAFT = 'DRAFT';
    case OPEN = 'OPEN';
    case PAID = 'PAID';
    case VOID = 'VOID';
    case EXPIRED = 'EXPIRED';

    public function isPayable(): bool
    {
        return $this === self::OPEN;
    }
}
