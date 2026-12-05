<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard(): void
    {
        $this->actingAs($user = User::factory()->create());

        $this->get('/dashboard')->assertOk();
    }

    public function test_unverified_users_are_redirected_to_email_verification(): void
    {
        $this->actingAs(User::factory()->unverified()->create());

        $this->get('/dashboard')->assertRedirect(route('verification.notice'));
    }

    public function test_owner_dashboard_includes_payment_readiness_and_calendar_data(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
            'contract_value' => 50_000_000,
        ]);

        $project->paymentTerms()->createMany([
            [
                'label' => 'DP',
                'amount' => 25_000_000,
                'due_date' => now()->addDays(2)->toDateString(),
                'payment_status' => PaymentTermStatus::PAID,
                'paid_at' => now(),
            ],
            [
                'label' => 'Pelunasan',
                'amount' => 25_000_000,
                'due_date' => now()->addDays(9)->toDateString(),
                'payment_status' => PaymentTermStatus::UNPAID,
            ],
        ]);

        $project->rundownItems()->create([
            'order_index' => 1,
            'session_name' => 'Akad',
            'scheduled_start' => now()->addDays(10)->setTime(9, 0),
            'scheduled_end' => now()->addDays(10)->setTime(10, 0),
            'target_roles' => ['MC'],
            'fixed_anchor' => true,
            'item_status' => 'DONE',
        ]);

        $this->actingAs($owner)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('canManage', true)
                ->where('stats.total_projects', 1)
                ->where('stats.active_projects', 1)
                ->where('stats.contract_value', 50_000_000)
                ->where('stats.crew_members', 0)
                ->where('payment.collection_rate', 50)
                ->where('payment.collected_total', 25_000_000)
                ->where('payment.outstanding_total', 25_000_000)
                ->has('payment.trend', 6)
                ->has('actions', 1)
                ->where('actions.0.kind', 'crew_missing')
                ->has('readiness', 1)
                ->has('calendarEvents', 1));
    }

    public function test_dashboard_prioritises_overdue_payments_and_unready_events(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $project = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(3)->toDateString(),
            'contract_value' => 40_000_000,
        ]);

        $project->paymentTerms()->create([
            'label' => 'DP',
            'amount' => 20_000_000,
            'due_date' => now()->subDays(2)->toDateString(),
            'payment_status' => PaymentTermStatus::UNPAID,
        ]);

        $this->actingAs($owner)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('actions', 2)
                ->where('actions.0.kind', 'payment_overdue')
                ->where('actions.0.amount', 20_000_000)
                ->where('actions.1.kind', 'rundown_missing')
                ->where('actions.1.days', 3));
    }

    public function test_show_director_dashboard_does_not_receive_financial_data(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
            'contract_value' => 50_000_000,
        ]);

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('canManage', false)
                ->where('payment', null)
                ->where('stats.contract_value', 0)
                ->has('actions', 1)
                ->where('actions.0.kind', 'crew_missing')
                ->has('calendarEvents', 1));
    }
}
