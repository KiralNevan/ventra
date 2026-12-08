<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\Organization;
use App\Models\User;
use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class OrganizationBrandingTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_pro_owner_can_upload_serve_and_remove_logo(): void
    {
        Storage::fake('local');

        [$owner, $organization] = $this->userWithOrganization();
        $this->makePro($organization);
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->actingAs($owner)
            ->post(route('organization.logo.update'), ['logo' => $this->png()])
            ->assertRedirect();

        $organization->refresh();
        $path = (string) $organization->logo_path;

        $this->assertNotSame('', $path);
        Storage::disk('local')->assertExists($path);

        $this->get(route('branding.logo', ['organization' => $organization->id]))
            ->assertOk();

        $this->get(route('portal.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.white_label', true)
                ->where('organization.logo_url', fn (?string $url): bool => is_string($url) && str_contains($url, '/branding/'.$organization->id)));

        $this->actingAs($owner)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.currentOrganization.white_label', true)
                ->where('auth.currentOrganization.logo_url', fn (?string $url): bool => is_string($url)));

        $this->actingAs($owner)
            ->delete(route('organization.logo.destroy'))
            ->assertRedirect();

        $this->assertNull($organization->fresh()->logo_path);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_starter_cannot_upload_logo(): void
    {
        Storage::fake('local');

        [$owner, $organization] = $this->userWithOrganization();

        $this->actingAs($owner)
            ->get(route('organization.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/organization')
                ->where('organization.white_label', false));

        $this->actingAs($owner)
            ->post(route('organization.logo.update'), ['logo' => $this->png()])
            ->assertForbidden();

        $this->assertNull($organization->fresh()->logo_path);
    }

    public function test_show_director_cannot_manage_branding(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('organization.edit'))
            ->assertForbidden();
    }

    public function test_downgrade_hides_existing_logo(): void
    {
        Storage::fake('local');

        [$owner, $organization] = $this->userWithOrganization();
        $this->makePro($organization);
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->actingAs($owner)
            ->post(route('organization.logo.update'), ['logo' => $this->png()])
            ->assertRedirect();

        $organization->forceFill([
            'plan_tier' => 'STARTER',
            'plan_expires_at' => null,
        ])->save();

        $this->get(route('branding.logo', ['organization' => $organization->id]))->assertNotFound();

        $this->get(route('portal.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('organization.white_label', false)
                ->where('organization.logo_url', null));
    }

    private function makePro(Organization $organization): void
    {
        $organization->forceFill([
            'plan_tier' => 'PRO',
            'plan_expires_at' => now()->addMonth(),
        ])->save();
    }

    private function png(): UploadedFile
    {
        $contents = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
            true,
        );

        $path = tempnam(sys_get_temp_dir(), 'ravlo-logo-').'.png';
        file_put_contents($path, $contents === false ? '' : $contents);

        return new UploadedFile($path, 'logo.png', 'image/png', null, true);
    }
}
