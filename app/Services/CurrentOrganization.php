<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Organization;
use RuntimeException;

final class CurrentOrganization
{
    private ?Organization $organization = null;

    public function set(?Organization $organization): void
    {
        $this->organization = $organization;
    }

    public function get(): ?Organization
    {
        return $this->organization;
    }

    public function id(): ?string
    {
        return $this->organization?->id;
    }

    public function require(): Organization
    {
        if ($this->organization === null) {
            throw new RuntimeException('Organisasi aktif belum di-resolve.');
        }

        return $this->organization;
    }

    public function forget(): void
    {
        $this->organization = null;
    }
}
