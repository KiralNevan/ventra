<?php

declare(strict_types=1);

namespace App\Payments\Enums;

enum PaymentStatus: string
{
    case PENDING = 'PENDING';
    case PAID = 'PAID';
    case EXPIRED = 'EXPIRED';
    case FAILED = 'FAILED';
    case CANCELLED = 'CANCELLED';
    case REFUNDED = 'REFUNDED';

    public function isFinal(): bool
    {
        return in_array($this, [
            self::PAID,
            self::EXPIRED,
            self::FAILED,
            self::CANCELLED,
            self::REFUNDED,
        ], true);
    }

    public function isPaid(): bool
    {
        return $this === self::PAID;
    }

    public function label(): string
    {
        return match ($this) {
            self::PENDING => 'Menunggu Pembayaran',
            self::PAID => 'Lunas',
            self::EXPIRED => 'Kedaluwarsa',
            self::FAILED => 'Gagal',
            self::CANCELLED => 'Dibatalkan',
            self::REFUNDED => 'Dikembalikan',
        };
    }
}
