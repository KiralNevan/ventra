<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrganizationProvisioningTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_organization_and_owner_membership(): void
    {
        $response = $this->post('/register', [
            'name' => 'Andi EO',
            'email' => 'andi@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'terms' => true,
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::query()->firstOrFail();
        $organization = Organization::query()->firstOrFail();

        $this->assertSame($organization->id, $user->current_organization_id);
        $this->assertSame(MembershipRole::OWNER, $user->roleIn($organization));
        $this->assertDatabaseHas('memberships', [
            'organization_id' => $organization->id,
            'user_id' => $user->id,
            'role' => 'owner',
        ]);
    }

    public function test_existing_user_without_organization_is_provisioned_on_first_request(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get('/dashboard')->assertOk();

        $user->refresh();

        $this->assertNotNull($user->current_organization_id);
        $this->assertDatabaseCount('organizations', 1);
        $this->assertSame(MembershipRole::OWNER, $user->roleIn($user->currentOrganization));
    }
}
