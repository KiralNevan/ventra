<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_project_creation_is_audited_without_request_payload(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $this->actingAs($owner)->post(route('projects.store'), [
            'title' => 'Pernikahan Audit',
            'client_name' => 'Klien Audit',
            'client_phone' => '08123456789',
            'event_date' => now()->addDays(20)->toDateString(),
            'venue' => 'Hotel Audit',
            'contract_value' => 50_000_000,
            'description' => 'Rahasia',
            'portal_pin' => '4321',
        ])->assertRedirect();

        $log = AuditLog::query()
            ->where('organization_id', $organization->id)
            ->where('action', 'projects.store')
            ->firstOrFail();

        $this->assertSame($owner->id, $log->user_id);
        $this->assertSame('Pernikahan Audit', $log->subject_label);
        $this->assertSame(302, $log->metadata['status']);
        $this->assertStringNotContainsString('4321', json_encode($log->metadata));
        $this->assertStringNotContainsString('Rahasia', json_encode($log->metadata));
    }

    public function test_login_is_audited_without_password(): void
    {
        $user = User::factory()->create([
            'email' => 'audit@example.com',
            'password' => bcrypt('password'),
        ]);

        $this->post(route('login'), [
            'email' => 'audit@example.com',
            'password' => 'password',
        ])->assertRedirect();

        $log = AuditLog::query()->where('action', 'auth.login')->where('user_id', $user->id)->firstOrFail();

        $this->assertStringNotContainsString('password', json_encode($log->metadata));
    }

    public function test_failed_login_is_audited(): void
    {
        User::factory()->create([
            'email' => 'failed@example.com',
            'password' => bcrypt('password'),
        ]);

        $this->post(route('login'), [
            'email' => 'failed@example.com',
            'password' => 'wrong-password',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'auth.failed',
        ]);
    }

    public function test_owner_can_view_audit_log(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        AuditLog::query()->create([
            'organization_id' => $organization->id,
            'user_id' => $owner->id,
            'action' => 'projects.store',
            'subject_label' => 'Pernikahan Audit',
            'metadata' => ['status' => 302],
        ]);

        $this->actingAs($owner)
            ->get(route('audit.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/audit')
                ->has('logs.data', 1)
                ->where('logs.data.0.action', 'projects.store'));
    }

    public function test_show_director_cannot_view_audit_log(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('audit.index'))
            ->assertForbidden();
    }
}
