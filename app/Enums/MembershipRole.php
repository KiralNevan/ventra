<?php

declare(strict_types=1);

namespace App\Enums;

enum MembershipRole: string
{
    case OWNER = 'owner';
    case ADMIN = 'admin';
    case SHOW_DIRECTOR = 'show_director';

    public function label(): string
    {
        return match ($this) {
            self::OWNER => 'Owner',
            self::ADMIN => 'Admin',
            self::SHOW_DIRECTOR => 'Show Director',
        };
    }

    public function canManageProject(): bool
    {
        return in_array($this, [self::OWNER, self::ADMIN], true);
    }

    public function canViewProject(): bool
    {
        return true;
    }
}
