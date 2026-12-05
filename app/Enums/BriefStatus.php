<?php

declare(strict_types=1);

namespace App\Enums;

enum BriefStatus: string
{
    case DRAFT = 'DRAFT';
    case REVIEW = 'REVIEW';
    case LOCKED = 'LOCKED';

    public function label(): string
    {
        return match ($this) {
            self::DRAFT => 'Draft',
            self::REVIEW => 'Review',
            self::LOCKED => 'Terkunci',
        };
    }
}
