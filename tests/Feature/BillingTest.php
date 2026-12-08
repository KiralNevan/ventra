<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\User;
use App\Payments\Enums\BillingInvoiceStatus;
use App\Payments\Models\BillingInvoice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class BillingTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_view_billing_page(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $this->actingAs($owner)
            ->get(route('billing.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/billing')
                ->where('usage.plan.tier', 'STARTER')
                ->has('plans', 3)
                ->has('invoices.data', 0)
                ->where('invoices.total', 0));
    }

    public function test_show_director_cannot_view_billing_page(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)->get(route('billing.index'))->assertForbidden();
    }

    public function test_manual_invoice_can_be_paid_and_activates_pro(): void
    {
        config([
            'payments.midtrans.server_key' => null,
            'payments.default' => 'manual',
        ]);

        [$owner, $organization] = $this->userWithOrganization();

        $this->actingAs($owner)
            ->post(route('billing.checkout'), ['plan' => 'PRO_MONTHLY'])
            ->assertRedirect(route('billing.index'));

        $invoice = BillingInvoice::query()->where('organization_id', $organization->id)->firstOrFail();
        $this->assertSame(199_000, $invoice->amount);
        $this->assertSame(BillingInvoiceStatus::OPEN, $invoice->status);

        $this->actingAs($owner)
            ->post(route('billing.invoices.mark-paid', ['invoice' => $invoice->id]))
            ->assertRedirect();

        $invoice->refresh();
        $organization->refresh();

        $this->assertSame(BillingInvoiceStatus::PAID, $invoice->status);
        $this->assertSame('PRO', $organization->plan_tier);
        $this->assertNotNull($organization->plan_expires_at);
        $this->assertTrue($organization->plan_expires_at->isFuture());
        $this->assertDatabaseHas('audit_logs', ['action' => 'billing.plan_activated']);
    }

    public function test_invoice_pdf_is_downloadable(): void
    {
        config(['payments.midtrans.server_key' => null]);

        [$owner, $organization] = $this->userWithOrganization();

        $this->actingAs($owner)->post(route('billing.checkout'), ['plan' => 'PRO_ANNUAL']);

        $invoice = BillingInvoice::query()->where('organization_id', $organization->id)->firstOrFail();

        $response = $this->actingAs($owner)->get(route('billing.invoices.pdf', ['invoice' => $invoice->id]));

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', (string) $response->getContent());
    }

    public function test_checkout_is_rate_limited(): void
    {
        config([
            'payments.midtrans.server_key' => null,
            'payments.default' => 'manual',
        ]);

        [$owner] = $this->userWithOrganization();

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->actingAs($owner)
                ->post(route('billing.checkout'), ['plan' => 'PRO_MONTHLY']);
        }

        $this->actingAs($owner)
            ->post(route('billing.checkout'), ['plan' => 'PRO_MONTHLY'])
            ->assertStatus(429);
    }

    public function test_starter_quota_blocks_second_active_project(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::ACTIVE,
            'event_date' => now()->addDays(10)->toDateString(),
        ]);

        $second = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::DRAFT,
            'event_date' => now()->addDays(20)->toDateString(),
        ]);

        $this->actingAs($owner)
            ->patch(route('projects.update', ['project' => $second]), [
                'title' => $second->title,
                'client_name' => $second->client_name,
                'client_phone' => $second->client_phone,
                'event_date' => $second->event_date->toDateString(),
                'venue' => $second->venue,
                'contract_value' => $second->contract_value,
                'status' => ProjectStatus::ACTIVE->value,
            ])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertSame(ProjectStatus::DRAFT, $second->fresh()->status);
    }

    public function test_paid_ppe_invoice_allows_second_active_project(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $this->projectFor($owner, $organization, ['status' => ProjectStatus::ACTIVE]);

        $second = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::DRAFT,
            'event_date' => now()->addDays(20)->toDateString(),
        ]);

        BillingInvoice::query()->create([
            'organization_id' => $organization->id,
            'project_id' => $second->id,
            'type' => BillingInvoice::TYPE_PAY_PER_EVENT,
            'amount' => 59_000,
            'status' => BillingInvoiceStatus::PAID,
            'due_date' => now()->toDateString(),
        ]);

        $this->actingAs($owner)
            ->patch(route('projects.update', ['project' => $second]), [
                'title' => $second->title,
                'client_name' => $second->client_name,
                'client_phone' => $second->client_phone,
                'event_date' => $second->event_date->toDateString(),
                'venue' => $second->venue,
                'contract_value' => $second->contract_value,
                'status' => ProjectStatus::ACTIVE->value,
            ])
            ->assertRedirect();

        $this->assertSame(ProjectStatus::ACTIVE, $second->fresh()->status);
    }

    public function test_pro_plan_allows_second_active_project(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $organization->forceFill(['plan_tier' => 'PRO', 'plan_expires_at' => now()->addMonth()])->save();

        $this->projectFor($owner, $organization, ['status' => ProjectStatus::ACTIVE]);

        $second = $this->projectFor($owner, $organization, [
            'status' => ProjectStatus::DRAFT,
            'event_date' => now()->addDays(20)->toDateString(),
        ]);

        $this->actingAs($owner)
            ->patch(route('projects.update', ['project' => $second]), [
                'title' => $second->title,
                'client_name' => $second->client_name,
                'client_phone' => $second->client_phone,
                'event_date' => $second->event_date->toDateString(),
                'venue' => $second->venue,
                'contract_value' => $second->contract_value,
                'status' => ProjectStatus::ACTIVE->value,
            ])
            ->assertRedirect();

        $this->assertSame(ProjectStatus::ACTIVE, $second->fresh()->status);
    }
}
