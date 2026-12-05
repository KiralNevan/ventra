<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\MembershipRole;
use App\Models\EventProject;
use App\Models\User;
use App\Services\CurrentOrganization;

final class EventProjectPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        $organization = app(CurrentOrganization::class)->get();

        return $organization !== null
            && $user->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN);
    }

    public function view(User $user, EventProject $project): bool
    {
        return $user->isMemberOf($project->organization);
    }

    public function update(User $user, EventProject $project): bool
    {
        return $user->hasRoleIn(
            $project->organization,
            MembershipRole::OWNER,
            MembershipRole::ADMIN,
        );
    }

    public function delete(User $user, EventProject $project): bool
    {
        return $this->update($user, $project);
    }

    public function operateRundown(User $user, EventProject $project): bool
    {
        return $user->hasRoleIn(
            $project->organization,
            MembershipRole::OWNER,
            MembershipRole::ADMIN,
            MembershipRole::SHOW_DIRECTOR,
        );
    }
}
