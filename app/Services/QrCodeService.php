<?php

declare(strict_types=1);

namespace App\Services;

use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\Writer\SvgWriter;

final class QrCodeService
{
    public function svg(string $data, int $size = 700): string
    {
        $builder = new Builder(
            writer: new SvgWriter,
            data: $data,
            size: $size,
            margin: 20,
            errorCorrectionLevel: ErrorCorrectionLevel::Medium,
        );

        return $builder->build()->getString();
    }
}
