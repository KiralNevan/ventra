<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\RundownOpen;
use App\Models\User;
use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownQrAnalyticsTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_generate_stable_qr_code(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $first = $this->actingAs($owner)->get(route('projects.qr.rundown', ['project' => $project]));
        $first->assertOk();
        $this->assertStringContainsString('image/svg+xml', (string) $first->headers->get('content-type'));
        $this->assertStringContainsString('<svg', (string) $first->getContent());

        $slug = $project->fresh()->rundown_qr_slug;
        $this->assertNotNull($slug);

        $second = $this->actingAs($owner)->get(route('projects.qr.rundown', ['project' => $project]));
        $second->assertOk();
        $this->assertSame($slug, $project->fresh()->rundown_qr_slug);
    }

    public function test_expired_qr_slug_is_rejected_and_rotated(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $slug = app(MagicLinkService::class)->ensureRundownQrSlug($project);
        $project->forceFill(['rundown_qr_expires_at' => now()->subMinute()])->save();

        $this->get(route('rundown.qr.show', ['slug' => $slug]))->assertNotFound();
        $this->getJson(route('rundown.qr.snapshot', ['slug' => $slug]))->assertNotFound();

        $newSlug = app(MagicLinkService::class)->ensureRundownQrSlug($project->fresh());

        $this->assertNotSame($slug, $newSlug);
        $this->get(route('rundown.qr.show', ['slug' => $newSlug]))->assertOk();
        $this->assertNotNull($project->fresh()->rundown_qr_expires_at);
    }

    public function test_public_qr_rundown_tracks_open_and_snapshot_does_not(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $slug = app(MagicLinkService::class)->ensureRundownQrSlug($project);

        $this->get(route('rundown.qr.show', ['slug' => $slug]))->assertOk();
        $this->assertDatabaseCount('rundown_opens', 1);

        $this->getJson(route('rundown.qr.snapshot', ['slug' => $slug]))->assertOk();
        $this->assertDatabaseCount('rundown_opens', 1);
    }

    public function test_token_rundown_tracks_open(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('rundown.show', ['token' => $token]))->assertOk();
        $this->assertDatabaseCount('rundown_opens', 1);

        $this->getJson(route('rundown.snapshot', ['token' => $token]))->assertOk();
        $this->assertDatabaseCount('rundown_opens', 1);
    }

    public function test_analytics_page_is_private_and_has_metrics(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, ['status' => ProjectStatus::ACTIVE]);

        RundownOpen::query()->withoutGlobalScope('organization')->create([
            'organization_id' => $organization->id,
            'project_id' => $project->id,
            'token_hash' => hash('sha256', 'test'),
            'ip_hash' => hash('sha256', '127.0.0.1'),
            'opened_at' => now(),
        ]);

        $this->actingAs($owner)
            ->get(route('analytics.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/analytics')
                ->where('summary.rundown_opens', 1)
                ->where('summary.unique_viewers', 1)
                ->has('opens_series', 14));

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)->get(route('analytics.index'))->assertForbidden();
    }

    public function test_invalid_qr_slug_returns_404(): void
    {
        $this->get(route('rundown.qr.show', ['slug' => 'invalid']))->assertNotFound();
        $this->getJson(route('rundown.qr.snapshot', ['slug' => 'invalid']))->assertNotFound();
    }
}
