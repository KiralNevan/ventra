<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;
use App\Services\MagicLinkService;
use App\Services\OrganizationProvisioner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProjectTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_project_and_receives_magic_links(): void
    {
        [$user, $organization] = $this->userWithOrganization();

        $response = $this->actingAs($user)->post(route('projects.store'), [
            'title' => 'Pernikahan Andi & Sari',
            'client_name' => 'Andi',
            'client_phone' => '08123456789',
            'event_date' => now()->addDays(30)->toDateString(),
            'venue' => 'Hotel Grand',
            'contract_value' => 75_000_000,
            'description' => 'Brief awal.',
            'portal_pin' => '1234',
        ]);

        $project = EventProject::query()
            ->withoutGlobalScope('organization')
            ->firstOrFail();

        $response->assertRedirect(route('projects.show', $project));
        $response->assertSessionHas('client_url');
        $response->assertSessionHas('rundown_url');

        $this->assertSame($organization->id, $project->organization_id);
        $this->assertSame($user->id, $project->created_by);
        $this->assertSame(ProjectStatus::DRAFT, $project->status);
        $this->assertNotNull($project->client_token_hash);
        $this->assertNotNull($project->rundown_token_hash);
        $this->assertNotNull($project->portal_pin_hash);
        $this->assertSame(75_000_000, $project->contract_value);
    }

    public function test_owner_can_view_project_detail(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->get(route('projects.show', $project))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('projects/show')
                ->where('project.id', $project->id)
                ->where('project.title', $project->title));
    }

    public function test_project_from_another_organization_is_not_visible(): void
    {
        [$ownerA, $organizationA] = $this->userWithOrganization();
        $projectA = $this->projectFor($ownerA, $organizationA);

        [$ownerB] = $this->userWithOrganization();

        $this->actingAs($ownerB)
            ->get(route('projects.show', $projectA))
            ->assertNotFound();
    }

    public function test_show_director_can_view_but_not_update_project(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('projects.show', $project))
            ->assertOk();

        $this->actingAs($showDirector)
            ->patch(route('projects.update', $project), [
                'title' => 'Diubah Show Director',
                'client_name' => $project->client_name,
                'client_phone' => $project->client_phone,
                'event_date' => $project->event_date->toDateString(),
                'venue' => $project->venue,
                'contract_value' => $project->contract_value,
                'status' => ProjectStatus::ACTIVE->value,
            ])
            ->assertForbidden();
    }

    public function test_client_portal_requires_correct_pin(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization, [
            'portal_pin_hash' => Hash::make('1234'),
        ]);

        $plain = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->get(route('portal.show', ['token' => $plain]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('portal/pin'));

        $this->post(route('portal.unlock', ['token' => $plain]), ['pin' => '0000'])
            ->assertSessionHasErrors('pin');

        $this->post(route('portal.unlock', ['token' => $plain]), ['pin' => '1234'])
            ->assertRedirect(route('portal.show', ['token' => $plain]));

        $this->get(route('portal.show', ['token' => $plain]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('portal/show'));
    }

    public function test_portal_pin_protects_mutating_actions(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization, [
            'portal_pin_hash' => Hash::make('1234'),
        ]);

        $plain = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->post(route('portal.brief.lock', ['token' => $plain]))->assertForbidden();
        $this->post(route('portal.change-requests.store', ['token' => $plain]), [
            'description' => 'Tambah photobooth',
        ])->assertForbidden();
        $this->post(route('portal.contract.accept', ['token' => $plain]))->assertForbidden();
        $this->post(route('portal.whatsapp-consent', ['token' => $plain]), ['consent' => true])->assertForbidden();

        $this->post(route('portal.unlock', ['token' => $plain]), ['pin' => '1234'])
            ->assertRedirect(route('portal.show', ['token' => $plain]));

        $this->post(route('portal.brief.lock', ['token' => $plain]))
            ->assertRedirect();

        $this->post(route('portal.contract.accept', ['token' => $plain]))
            ->assertRedirect();

        $this->assertNotNull($project->fresh()->contract_accepted_at);
    }

    public function test_client_can_grant_and_revoke_whatsapp_consent(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $plain = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->post(route('portal.whatsapp-consent', ['token' => $plain]), ['consent' => true])
            ->assertRedirect();

        $project->refresh();
        $this->assertNotNull($project->whatsapp_consent_at);
        $this->assertNotNull($project->whatsapp_consent_ip);

        $this->post(route('portal.whatsapp-consent', ['token' => $plain]), ['consent' => false])
            ->assertRedirect();

        $project->refresh();
        $this->assertNull($project->whatsapp_consent_at);
        $this->assertNull($project->whatsapp_consent_ip);
    }

    public function test_client_portal_works_without_pin(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $plain = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->get(route('portal.show', ['token' => $plain]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('portal/show')
                ->where('project.title', $project->title));
    }

    public function test_invalid_and_expired_tokens_are_rejected(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->get(route('portal.show', ['token' => 'invalid-token']))->assertNotFound();

        $plain = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);
        $project->forceFill(['token_expires_at' => now()->subMinute()])->save();

        $this->get(route('portal.show', ['token' => $plain]))->assertNotFound();
    }

    public function test_rundown_token_cannot_open_client_portal(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $rundownToken = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('portal.show', ['token' => $rundownToken]))->assertNotFound();
    }

    public function test_show_director_does_not_receive_financial_data(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('projects.show', $project))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('canManage', false)
                ->where('project.contract_value', 0)
                ->has('terms', 0)
                ->has('files', 0)
                ->where('profit.revenue', 0));
    }

    public function test_show_director_dashboard_and_project_list_hide_contract_value(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $this->projectFor($owner, $organization, ['contract_value' => 99_000_000]);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('canManage', false)
                ->where('stats.contract_value', 0));

        $this->actingAs($showDirector)
            ->get(route('projects.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('canManage', false)
                ->where('projects.data.0.contract_value', 0));
    }

    public function test_public_portal_has_security_headers(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->get(route('portal.show', ['token' => $token]))
            ->assertOk()
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_global_scope_fails_closed_without_organization_context(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $this->projectFor($owner, $organization);

        app(CurrentOrganization::class)->forget();

        $this->assertSame(0, EventProject::query()->count());
        $this->assertSame(
            1,
            EventProject::query()->withoutGlobalScope('organization')->count(),
        );
    }

    /**
     * @return array{0: User, 1: Organization}
     */
    private function userWithOrganization(): array
    {
        $user = User::factory()->create();
        $organization = app(OrganizationProvisioner::class)->createFor($user);

        return [$user, $organization];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function projectFor(User $user, Organization $organization, array $overrides = []): EventProject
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
