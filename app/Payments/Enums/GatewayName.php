<?php

declare(strict_types=1);

namespace App\Payments\Enums;

enum GatewayName: string
{
    case MIDTRANS = 'midtrans';
    case MANUAL = 'manual';
    case XENDIT = 'xendit';

    public function label(): string
    {
        return match ($this) {
            self::MIDTRANS => 'Midtrans',
            self::MANUAL => 'Transfer Manual',
            self::XENDIT => 'Xendit',
        };
    }
}
