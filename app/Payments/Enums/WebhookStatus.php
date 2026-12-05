<?php

declare(strict_types=1);

namespace App\Payments\Enums;

enum WebhookStatus: string
{
    case RECEIVED = 'RECEIVED';
    case PROCESSED = 'PROCESSED';
    case FAILED = 'FAILED';
    case IGNORED = 'IGNORED';
}
