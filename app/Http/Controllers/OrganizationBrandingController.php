<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Models\Organization;
use App\Services\CurrentOrganization;
use App\Services\OrganizationBranding;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class OrganizationBrandingController extends Controller
{
    public function edit(
        Request $request,
        CurrentOrganization $current,
        OrganizationBranding $branding,
    ): Response {
        $organization = $current->require();
        $this->authorizeManage($request, $organization);

        return Inertia::render('settings/organization', [
            'organization' => [
                'id' => $organization->id,
                ...$branding->for($organization),
            ],
            'upload_max_kb' => 2048,
        ]);
    }

    public function update(
        Request $request,
        CurrentOrganization $current,
        OrganizationBranding $branding,
    ): RedirectResponse {
        $organization = $current->require();
        $this->authorizeManage($request, $organization);

        abort_unless(
            $branding->for($organization)['white_label'],
            403,
            'White-label tersedia di paket Pro.',
        );

        $request->validate([
            'logo' => ['required', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
        ]);

        if ($organization->logo_path !== null) {
            Storage::disk('local')->delete($organization->logo_path);
        }

        $path = $request->file('logo')?->store("organizations/{$organization->id}", 'local');

        abort_unless(is_string($path) && $path !== '', 422, 'Logo gagal diunggah.');

        $organization->forceFill(['logo_path' => $path])->save();

        return back()->with('success', 'Logo organisasi diperbarui.');
    }

    public function destroy(
        Request $request,
        CurrentOrganization $current,
    ): RedirectResponse {
        $organization = $current->require();
        $this->authorizeManage($request, $organization);

        if ($organization->logo_path !== null) {
            Storage::disk('local')->delete($organization->logo_path);
            $organization->forceFill(['logo_path' => null])->save();
        }

        return back()->with('success', 'Logo organisasi dihapus.');
    }

    public function show(Organization $organization, OrganizationBranding $branding): StreamedResponse
    {
        abort_unless($branding->for($organization)['white_label'], 404);
        abort_if($organization->logo_path === null, 404);
        abort_unless(Storage::disk('local')->exists($organization->logo_path), 404);

        return Storage::disk('local')->response($organization->logo_path, null, [
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    private function authorizeManage(Request $request, Organization $organization): void
    {
        abort_unless(
            $request->user()?->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN),
            403,
        );
    }
}
