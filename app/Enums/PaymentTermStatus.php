<?php

declare(strict_types=1);

namespace App\Enums;

enum PaymentTermStatus: string
{
    case UNPAID = 'UNPAID';
    case PENDING = 'PENDING';
    case PAID = 'PAID';
    case EXPIRED = 'EXPIRED';

    public function label(): string
    {
        return match ($this) {
            self::UNPAID => 'Belum Dibayar',
            self::PENDING => 'Menunggu Verifikasi',
            self::PAID => 'Lunas',
            self::EXPIRED => 'Kedaluwarsa',
        };
    }
}
