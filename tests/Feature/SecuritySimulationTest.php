<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class SecuritySimulationTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_guest_cannot_access_admin_routes(): void
    {
        $this->get(route('projects.index'))->assertRedirect(route('login'));
        $this->get(route('members.index'))->assertRedirect(route('login'));
    }

    public function test_sql_injection_in_search_does_not_bypass_tenant_scope(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $this->projectFor($user, $organization, ['title' => 'Pernikahan Aman']);

        $this->actingAs($user)
            ->get(route('projects.index', ['search' => "' OR 1=1 --"]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('projects.total', 0));
    }

    public function test_xss_payload_in_project_title_is_escaped(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $payload = '<script>alert(1)</script>';
        $project = $this->projectFor($user, $organization, ['title' => $payload]);

        $response = $this->actingAs($user)->get(route('projects.show', $project));

        $response->assertOk();
        $this->assertStringNotContainsString($payload, $response->getContent());
        $this->assertStringContainsString('&lt;script&gt;alert(1)', $response->getContent());
    }

    public function test_public_token_endpoints_reject_invalid_tokens(): void
    {
        $this->get('/p/invalid-token')->assertNotFound();
        $this->get('/r/invalid-token')->assertNotFound();
        $this->get('/checkin/invalid-token')->assertNotFound();
    }

    public function test_show_director_cannot_access_member_management(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('members.index'))
            ->assertForbidden();

        $this->actingAs($showDirector)
            ->get(route('crew.index'))
            ->assertForbidden();
    }

    public function test_crew_and_members_are_standalone_pages(): void
    {
        [$owner] = $this->userWithOrganization();

        $this->actingAs($owner)
            ->get(route('crew.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('crew/index'));

        $this->actingAs($owner)
            ->get(route('members.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('members/index'));

        $this->actingAs($owner)
            ->get('/settings/crew')
            ->assertRedirect('/crew');

        $this->actingAs($owner)
            ->get('/settings/members')
            ->assertRedirect('/members');
    }
}
