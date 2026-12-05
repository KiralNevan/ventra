<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\CurrentOrganization;
use App\Services\OrganizationProvisioner;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ResolveCurrentOrganization
{
    public function __construct(
        private readonly CurrentOrganization $current,
        private readonly OrganizationProvisioner $provisioner,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            $this->current->forget();

            return $next($request);
        }

        $organization = $user->currentOrganization;

        if ($organization !== null && ! $user->isMemberOf($organization)) {
            $organization = null;
        }

        $organization ??= $user->organizations()->first();
        $organization ??= $this->provisioner->createFor($user);

        if ($user->current_organization_id !== $organization->id) {
            $user->forceFill([
                'current_organization_id' => $organization->id,
            ])->save();
        }

        $this->current->set($organization);

        return $next($request);
    }
}
