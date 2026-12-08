<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Organization;

final class OrganizationBranding
{
    public function __construct(
        private readonly PlanService $plans,
    ) {}

    /**
     * @return array{name: string, logo_url: string|null, white_label: bool}
     */
    public function for(Organization $organization): array
    {
        $whiteLabel = $this->plans->whiteLabelEnabled($organization);

        return [
            'name' => $organization->name,
            'logo_url' => $whiteLabel ? $organization->logoUrl() : null,
            'white_label' => $whiteLabel,
        ];
    }
}
