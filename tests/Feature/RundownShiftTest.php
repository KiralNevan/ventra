<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Models\RundownItem;
use App\Models\User;
use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownShiftTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_shift_moves_items_until_next_fixed_anchor(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $first = $this->item($project->id, 1, 'Akad', '09:00', '10:00', false);
        $anchor = $this->item($project->id, 2, 'Resepsi', '10:00', '11:00', true);
        $after = $this->item($project->id, 3, 'Hiburan', '11:00', '12:00', false);

        $this->actingAs($user)
            ->patch(route('projects.rundown.shift', $project), [
                'from_item_id' => $first->id,
                'shift_minutes' => 15,
            ])
            ->assertRedirect();

        $this->assertSame('09:15', $first->fresh()->scheduled_start->format('H:i'));
        $this->assertSame('10:00', $anchor->fresh()->scheduled_start->format('H:i'));
        $this->assertSame('11:00', $after->fresh()->scheduled_start->format('H:i'));
        $this->assertSame(1, $project->fresh()->version);
    }

    public function test_show_director_can_shift_rundown(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $item = $this->item($project->id, 1, 'Akad', '09:00', '10:00');

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->patch(route('projects.rundown.shift', $project), [
                'from_item_id' => $item->id,
                'shift_minutes' => 5,
            ])
            ->assertRedirect();

        $this->assertSame('09:05', $item->fresh()->scheduled_start->format('H:i'));
    }

    public function test_fixed_anchor_cannot_be_shifted_directly(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $anchor = $this->item($project->id, 1, 'Akad', '09:00', '10:00', true);

        $this->actingAs($user)
            ->patch(route('projects.rundown.shift', $project), [
                'from_item_id' => $anchor->id,
                'shift_minutes' => 15,
            ])
            ->assertSessionHasErrors('from_item_id');
    }

    public function test_shift_crosses_midnight(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $item = $this->item($project->id, 1, 'After Party', '23:50', '23:55');

        $this->actingAs($user)
            ->patch(route('projects.rundown.shift', $project), [
                'from_item_id' => $item->id,
                'shift_minutes' => 15,
            ])
            ->assertRedirect();

        $this->assertSame('00:05', $item->fresh()->scheduled_start->format('H:i'));
    }

    public function test_broadcast_and_snapshot_include_active_message(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $this->item($project->id, 1, 'Akad', '09:00', '10:00');

        $this->actingAs($user)
            ->post(route('projects.rundown.broadcast', $project), [
                'message' => 'Akad dimulai 10 menit lagi.',
                'severity' => 'warning',
            ])
            ->assertRedirect();

        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->getJson(route('rundown.snapshot', ['token' => $token]))
            ->assertOk()
            ->assertJsonPath('broadcast.message', 'Akad dimulai 10 menit lagi.')
            ->assertJsonPath('items.0.session_name', 'Akad');
    }

    public function test_public_snapshot_hides_internal_notes(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $item = $this->item($project->id, 1, 'Akad', '09:00', '10:00');
        $item->forceFill(['notes' => 'Catatan internal EO'])->save();

        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->getJson(route('rundown.snapshot', ['token' => $token]))
            ->assertOk()
            ->assertJsonPath('items.0.notes', null);
    }

    private function item(
        string $projectId,
        int $order,
        string $name,
        string $start,
        string $end,
        bool $fixedAnchor = false,
    ): RundownItem {
        return RundownItem::create([
            'project_id' => $projectId,
            'order_index' => $order,
            'session_name' => $name,
            'scheduled_start' => now()->setTimeFromTimeString($start),
            'scheduled_end' => now()->setTimeFromTimeString($end),
            'target_roles' => ['ALL'],
            'fixed_anchor' => $fixedAnchor,
        ]);
    }
}
