<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\BriefStatus;
use App\Enums\ChangeRequestRequester;
use App\Enums\ChangeRequestStatus;
use App\Enums\PaymentTermStatus;
use App\Models\PaymentTerm;
use App\Services\BriefService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class BriefChangeRequestTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_update_and_lock_brief(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->put(route('projects.brief.update', $project), [
                'content' => 'Brief awal: dekorasi rustic, 200 tamu.',
            ])
            ->assertRedirect();

        $brief = $project->brief()->firstOrFail();

        $this->assertSame('Brief awal: dekorasi rustic, 200 tamu.', $brief->content);
        $this->assertSame(2, $brief->version);

        $this->actingAs($user)
            ->post(route('projects.brief.lock', $project))
            ->assertRedirect();

        $brief->refresh();

        $this->assertSame(BriefStatus::LOCKED, $brief->status);
        $this->assertNotNull($brief->locked_at);

        $this->actingAs($user)
            ->put(route('projects.brief.update', $project), [
                'content' => 'Perubahan langsung setelah lock.',
            ])
            ->assertSessionHasErrors('content');
    }

    public function test_change_request_requires_both_approvals_and_creates_payment_term(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $briefs = app(BriefService::class);
        $briefs->ensure($project, $user->id);

        $changeRequest = $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::EO,
            'Tambah photobooth',
            3_500_000,
            $user->id,
        );

        $this->assertSame(ChangeRequestStatus::PENDING_CLIENT, $changeRequest->status);
        $this->assertNull($changeRequest->client_approved_at);
        $this->assertNotNull($changeRequest->eo_approved_at);

        $briefs->approve($changeRequest, ChangeRequestRequester::CLIENT);

        $changeRequest->refresh();

        $this->assertSame(ChangeRequestStatus::APPROVED, $changeRequest->status);
        $this->assertNotNull($changeRequest->client_approved_at);
        $this->assertNotNull($changeRequest->payment_term_id);

        $term = PaymentTerm::query()->findOrFail($changeRequest->payment_term_id);
        $this->assertSame(3_500_000, $term->amount);
        $this->assertSame(PaymentTermStatus::UNPAID, $term->payment_status);
    }

    public function test_rejected_change_request_cannot_be_approved_again(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $briefs = app(BriefService::class);
        $briefs->ensure($project, $user->id);

        $changeRequest = $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::EO,
            'Tambah lighting',
            1_000_000,
            $user->id,
        );

        $briefs->reject($changeRequest);

        $this->expectException(ValidationException::class);

        $briefs->approve($changeRequest->refresh(), ChangeRequestRequester::CLIENT);
    }

    public function test_zero_fee_change_request_is_applied_immediately(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $briefs = app(BriefService::class);
        $briefs->ensure($project, $user->id);

        $changeRequest = $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::CLIENT,
            'Ganti warna bunga menjadi putih.',
            0,
        );

        $briefs->approve($changeRequest, ChangeRequestRequester::EO);

        $changeRequest->refresh();
        $brief = $project->brief()->firstOrFail();

        $this->assertSame(ChangeRequestStatus::APPLIED, $changeRequest->status);
        $this->assertNotNull($changeRequest->applied_at);
        $this->assertStringContainsString('Ganti warna bunga menjadi putih.', $brief->content);
    }
}
