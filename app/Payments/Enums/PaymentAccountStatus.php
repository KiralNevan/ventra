<?php

declare(strict_types=1);

namespace App\Payments\Enums;

enum PaymentAccountStatus: string
{
    case PENDING = 'PENDING';
    case ACTIVE = 'ACTIVE';
    case SUSPENDED = 'SUSPENDED';
}
