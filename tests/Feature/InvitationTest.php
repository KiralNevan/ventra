<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\User;
use App\Services\InvitationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_invite_member_and_get_invite_link(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $response = $this->actingAs($owner)->post(route('members.invite'), [
            'email' => 'newmember@example.com',
            'role' => MembershipRole::SHOW_DIRECTOR->value,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $response->assertSessionHas('invite_url');

        $this->assertDatabaseHas('invitations', [
            'organization_id' => $organization->id,
            'email' => 'newmember@example.com',
            'role' => 'show_director',
        ]);
    }

    public function test_invited_user_can_accept_and_join_organization(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $result = app(InvitationService::class)->invite(
            $organization,
            'invited@example.com',
            MembershipRole::ADMIN,
            $owner->id,
        );

        $invited = User::factory()->create(['email' => 'invited@example.com']);

        $this->actingAs($invited)
            ->post(route('invitations.accept', ['token' => $result['token']]))
            ->assertRedirect(route('dashboard'));

        $invited->refresh();

        $this->assertSame($organization->id, $invited->current_organization_id);
        $this->assertSame(MembershipRole::ADMIN, $invited->roleIn($organization));
        $this->assertNotNull($result['invitation']->fresh()->accepted_at);
    }

    public function test_invitation_cannot_be_accepted_with_another_email(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $result = app(InvitationService::class)->invite(
            $organization,
            'target@example.com',
            MembershipRole::SHOW_DIRECTOR,
            $owner->id,
        );

        $other = User::factory()->create(['email' => 'other@example.com']);

        $this->actingAs($other)
            ->post(route('invitations.accept', ['token' => $result['token']]))
            ->assertSessionHasErrors('invitation');
    }

    public function test_expired_invitation_is_rejected(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $result = app(InvitationService::class)->invite(
            $organization,
            'expired@example.com',
            MembershipRole::SHOW_DIRECTOR,
            $owner->id,
        );

        $result['invitation']->forceFill(['expires_at' => now()->subMinute()])->save();

        $this->get(route('invitations.show', ['token' => $result['token']]))->assertNotFound();
    }

    public function test_show_director_cannot_invite_member(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $showDirector = User::factory()->create();

        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->post(route('members.invite'), [
                'email' => 'nope@example.com',
                'role' => MembershipRole::ADMIN->value,
            ])
            ->assertForbidden();
    }

    public function test_admin_cannot_invite_another_owner(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $admin = User::factory()->create();

        $organization->memberships()->create([
            'user_id' => $admin->id,
            'role' => MembershipRole::ADMIN,
        ]);

        $this->actingAs($admin)
            ->post(route('members.invite'), [
                'email' => 'newowner@example.com',
                'role' => MembershipRole::OWNER->value,
            ])
            ->assertForbidden();
    }
}
