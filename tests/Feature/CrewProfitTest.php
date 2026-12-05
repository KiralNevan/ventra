<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ChangeRequestRequester;
use App\Enums\MembershipRole;
use App\Enums\PaymentTermStatus;
use App\Models\CrewMember;
use App\Models\ExpenseItem;
use App\Models\PaymentTerm;
use App\Models\User;
use App\Services\BriefService;
use App\Services\CrewService;
use App\Services\ProfitService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class CrewProfitTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_assign_crew_and_get_checkin_link(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $crew = $this->crew($organization->id, 'Budi MC', 'MC', 1_500_000);

        $response = $this->actingAs($user)->post(route('projects.crew.store', $project), [
            'crew_member_id' => $crew->id,
            'agreed_fee' => 1_500_000,
            'transport_allowance' => 200_000,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('checkin_url');

        $this->assertDatabaseHas('crew_assignments', [
            'project_id' => $project->id,
            'crew_member_id' => $crew->id,
            'agreed_fee' => 1_500_000,
            'transport_allowance' => 200_000,
        ]);
    }

    public function test_crew_cannot_be_double_booked_on_same_date(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $projectA = $this->projectFor($user, $organization, ['event_date' => now()->addDays(10)->toDateString()]);
        $projectB = $this->projectFor($user, $organization, ['event_date' => now()->addDays(10)->toDateString()]);
        $crew = $this->crew($organization->id, 'Budi MC', 'MC', 1_500_000);

        app(CrewService::class)->assign($projectA, $crew, 1_500_000, 0);

        $this->actingAs($user)
            ->post(route('projects.crew.store', $projectB), [
                'crew_member_id' => $crew->id,
                'agreed_fee' => 1_500_000,
            ])
            ->assertSessionHasErrors('crew_member_id');
    }

    public function test_crew_can_check_in_via_magic_link(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $crew = $this->crew($organization->id, 'Budi MC', 'MC', 1_500_000);

        $result = app(CrewService::class)->assign($project, $crew, 1_500_000, 0);

        $this->get(route('checkin.show', ['token' => $result['token']]))->assertOk();

        $this->post(route('checkin.store', ['token' => $result['token']]))->assertRedirect();

        $this->assertNotNull($result['assignment']->fresh()->checked_in_at);
    }

    public function test_profit_summary_matches_revenue_minus_costs(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization, ['contract_value' => 100_000_000]);

        $crew = $this->crew($organization->id, 'Budi MC', 'MC', 10_000_000);
        app(CrewService::class)->assign($project, $crew, 10_000_000, 1_000_000);

        ExpenseItem::create([
            'project_id' => $project->id,
            'category' => 'Dekorasi',
            'vendor_name' => 'Vendor A',
            'amount' => 2_000_000,
        ]);

        $briefs = app(BriefService::class);
        $briefs->ensure($project, $user->id);
        $changeRequest = $briefs->createChangeRequest($project, ChangeRequestRequester::EO, 'Tambah photobooth', 5_000_000, $user->id);
        $briefs->approve($changeRequest, ChangeRequestRequester::CLIENT);

        PaymentTerm::create([
            'project_id' => $project->id,
            'label' => 'DP',
            'amount' => 50_000_000,
            'due_date' => now()->addDays(5)->toDateString(),
            'payment_status' => PaymentTermStatus::PAID,
            'paid_at' => now(),
        ]);

        $summary = app(ProfitService::class)->summary($project);

        $this->assertSame(105_000_000, $summary['revenue']);
        $this->assertSame(11_000_000, $summary['crew_cost']);
        $this->assertSame(2_000_000, $summary['expense_cost']);
        $this->assertSame(92_000_000, $summary['profit']);
        $this->assertSame(50_000_000, $summary['cash_in']);
    }

    public function test_show_director_can_access_rundown_control(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('projects.rundown.control', $project))
            ->assertOk();
    }

    public function test_checkin_link_expires_after_event_window(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $crew = $this->crew($organization->id, 'Budi MC', 'MC', 1_500_000);

        $result = app(CrewService::class)->assign($project, $crew, 1_500_000, 0);
        $result['assignment']->forceFill(['checkin_expires_at' => now()->subMinute()])->save();

        $this->get(route('checkin.show', ['token' => $result['token']]))->assertNotFound();
    }

    private function crew(string $organizationId, string $name, string $role, int $fee): CrewMember
    {
        return CrewMember::create([
            'organization_id' => $organizationId,
            'full_name' => $name,
            'phone' => '081200000000',
            'skill_role' => $role,
            'default_fee' => $fee,
        ]);
    }
}
