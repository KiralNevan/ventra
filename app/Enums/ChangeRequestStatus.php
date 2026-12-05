<?php

declare(strict_types=1);

namespace App\Enums;

enum ChangeRequestStatus: string
{
    case PENDING_CLIENT = 'PENDING_CLIENT';
    case PENDING_EO = 'PENDING_EO';
    case APPROVED = 'APPROVED';
    case REJECTED = 'REJECTED';
    case PAID = 'PAID';
    case APPLIED = 'APPLIED';
    case EXPIRED = 'EXPIRED';

    public function label(): string
    {
        return match ($this) {
            self::PENDING_CLIENT => 'Menunggu Klien',
            self::PENDING_EO => 'Menunggu EO',
            self::APPROVED => 'Disetujui',
            self::REJECTED => 'Ditolak',
            self::PAID => 'Dibayar',
            self::APPLIED => 'Diterapkan',
            self::EXPIRED => 'Kedaluwarsa',
        };
    }
}
