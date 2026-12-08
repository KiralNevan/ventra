<?php

namespace App\Http\Middleware;

use App\Services\CurrentOrganization;
use App\Services\OrganizationBranding;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        $user = $request->user();
        $currentOrganization = app(CurrentOrganization::class)->get();

        $currentOrganizationData = $currentOrganization !== null
            ? [
                ...$currentOrganization->only(['id', 'name', 'slug', 'plan_tier']),
                ...app(OrganizationBranding::class)->for($currentOrganization),
            ]
            : null;

        return array_merge(parent::share($request), [
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $user,
                'currentOrganization' => $currentOrganizationData,
                'role' => $user !== null && $currentOrganization !== null
                    ? $user->roleIn($currentOrganization)?->value
                    : null,
            ],
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'client_url' => $request->session()->get('client_url'),
                'rundown_url' => $request->session()->get('rundown_url'),
                'invite_url' => $request->session()->get('invite_url'),
                'checkin_url' => $request->session()->get('checkin_url'),
                'billing_instructions' => $request->session()->get('billing_instructions'),
                'upgrade_url' => $request->session()->get('upgrade_url'),
            ],
        ]);
    }
}
