<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\MembershipRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class OrganizationProvisioner
{
    public function createFor(User $user, ?string $name = null): Organization
    {
        return DB::transaction(function () use ($user, $name): Organization {
            $organizationName = $name ?: 'Workspace '.$user->name;

            $organization = Organization::create([
                'name' => $organizationName,
                'slug' => $this->uniqueSlug($organizationName),
                'plan_tier' => 'STARTER',
            ]);

            $organization->memberships()->create([
                'user_id' => $user->getKey(),
                'role' => MembershipRole::OWNER,
            ]);

            $user->forceFill([
                'current_organization_id' => $organization->getKey(),
            ])->save();

            return $organization;
        });
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'workspace';
        $slug = $base;
        $counter = 1;

        while (Organization::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.(++$counter);
        }

        return $slug;
    }
}
