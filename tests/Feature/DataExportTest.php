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

class DataExportTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_view_data_export_page(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $this->projectFor($owner, $organization);

        $this->actingAs($owner)
            ->get(route('data.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/data')
                ->where('counts.projects', 1));
    }

    public function test_show_director_cannot_export_data(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)->get(route('data.projects'))->assertForbidden();
    }

    public function test_projects_csv_exports_and_escapes_formula_like_values(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $this->projectFor($owner, $organization, ['title' => '=SUM(1,1)']);

        $response = $this->actingAs($owner)->get(route('data.projects'));

        $response->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('content-type'));
        $this->assertStringContainsString("'=SUM(1,1)", $response->streamedContent());
    }

    public function test_rundown_csv_exports(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $project->rundownItems()->create([
            'order_index' => 1,
            'session_name' => 'Akad Nikah',
            'scheduled_start' => now()->addDays(10)->setTime(9, 0),
            'scheduled_end' => now()->addDays(10)->setTime(10, 0),
            'target_roles' => ['MC'],
            'fixed_anchor' => true,
            'item_status' => 'DONE',
        ]);

        $response = $this->actingAs($owner)->get(route('data.rundown', ['project' => $project]));

        $response->assertOk();
        $this->assertStringContainsString('Akad Nikah', $response->streamedContent());
    }

    public function test_prune_removes_only_old_data(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $old = AuditLog::query()->create([
            'organization_id' => $organization->id,
            'user_id' => $owner->id,
            'action' => 'old.action',
        ]);
        $old->forceFill(['created_at' => now()->subMonths(13)])->save();

        $recent = AuditLog::query()->create([
            'organization_id' => $organization->id,
            'user_id' => $owner->id,
            'action' => 'recent.action',
        ]);

        $this->artisan('data:prune')->assertSuccessful();

        $this->assertDatabaseMissing('audit_logs', ['id' => $old->id]);
        $this->assertDatabaseHas('audit_logs', ['id' => $recent->id]);
    }
}
