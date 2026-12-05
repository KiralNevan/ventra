<?php

declare(strict_types=1);

namespace App\Enums;

enum ChangeRequestRequester: string
{
    case CLIENT = 'CLIENT';
    case EO = 'EO';
}
