<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownCrudTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_add_update_reorder_and_delete_rundown_items(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $this->actingAs($owner)->post(route('projects.rundown.items.store', ['project' => $project]), [
            'session_name' => 'Akad Nikah',
            'start' => '09:00',
            'end' => '10:00',
            'target_roles' => 'MC, Sound, ALL',
            'fixed_anchor' => true,
            'notes' => 'Catatan internal',
            'item_status' => 'PENDING',
        ])->assertRedirect();

        $first = $project->rundownItems()->firstOrFail();
        $this->assertSame(['MC', 'Sound', 'ALL'], $first->target_roles);
        $this->assertTrue($first->fixed_anchor);
        $this->assertSame(1, $project->fresh()->version);

        $this->actingAs($owner)->post(route('projects.rundown.items.store', ['project' => $project]), [
            'session_name' => 'Resepsi',
            'start' => '11:00',
            'end' => '13:00',
            'target_roles' => 'ALL',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $this->assertCount(2, $project->rundownItems()->get());

        $second = $project->rundownItems()->where('session_name', 'Resepsi')->firstOrFail();

        $this->actingAs($owner)->patch(route('projects.rundown.items.update', ['project' => $project, 'item' => $first]), [
            'session_name' => 'Akad Nikah (Revisi)',
            'start' => '09:30',
            'end' => '10:30',
            'target_roles' => 'MC',
            'fixed_anchor' => true,
            'notes' => null,
            'item_status' => 'DONE',
        ])->assertRedirect();

        $this->assertSame('Akad Nikah (Revisi)', $first->fresh()->session_name);
        $this->assertSame('DONE', $first->fresh()->item_status);

        $this->actingAs($owner)->post(route('projects.rundown.reorder', ['project' => $project]), [
            'ids' => [$second->id, $first->id],
        ])->assertRedirect();

        $this->assertSame(1, $second->fresh()->order_index);
        $this->assertSame(2, $first->fresh()->order_index);

        $this->actingAs($owner)
            ->delete(route('projects.rundown.items.destroy', ['project' => $project, 'item' => $second]))
            ->assertRedirect();

        $this->assertDatabaseMissing('rundown_items', ['id' => $second->id]);
        $this->assertSame(1, $first->fresh()->order_index);
    }

    public function test_cross_midnight_end_time_moves_to_next_day(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $this->actingAs($owner)->post(route('projects.rundown.items.store', ['project' => $project]), [
            'session_name' => 'After Party',
            'start' => '23:00',
            'end' => '01:00',
            'target_roles' => 'ALL',
        ])->assertRedirect();

        $item = $project->rundownItems()->firstOrFail();
        $this->assertTrue($item->scheduled_end->greaterThan($item->scheduled_start));
        $this->assertSame($item->scheduled_start->copy()->addDay()->toDateString(), $item->scheduled_end->toDateString());
    }

    public function test_show_director_cannot_edit_rundown_structure(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)->post(route('projects.rundown.items.store', ['project' => $project]), [
            'session_name' => 'Tidak Boleh',
            'start' => '09:00',
            'end' => '10:00',
        ])->assertForbidden();
    }
}
