<?php

declare(strict_types=1);

namespace Tests\Concerns;

use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\User;
use App\Services\OrganizationProvisioner;

trait CreatesVentraData
{
    /**
     * @return array{0: User, 1: Organization}
     */
    protected function userWithOrganization(): array
    {
        $user = User::factory()->create();
        $organization = app(OrganizationProvisioner::class)->createFor($user);

        return [$user, $organization];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function projectFor(User $user, Organization $organization, array $overrides = []): EventProject
    {
        return EventProject::query()
            ->withoutGlobalScope('organization')
            ->create([
                'organization_id' => $organization->id,
                'created_by' => $user->id,
                'title' => 'Pernikahan Contoh',
                'client_name' => 'Klien Contoh',
                'client_phone' => '081200000000',
                'event_date' => now()->addDays(21)->toDateString(),
                'venue' => 'Ballroom Contoh',
                'contract_value' => 50_000_000,
                'status' => ProjectStatus::DRAFT,
                'timezone' => 'Asia/Jakarta',
                ...$overrides,
            ]);
    }
}
