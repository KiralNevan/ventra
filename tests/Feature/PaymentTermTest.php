<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ChangeRequestRequester;
use App\Enums\ChangeRequestStatus;
use App\Enums\PaymentTermStatus;
use App\Models\PaymentTerm;
use App\Services\BriefService;
use App\Services\MagicLinkService;
use App\Services\PaymentTermService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class PaymentTermTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_create_payment_term(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->post(route('projects.terms.store', $project), [
                'label' => 'DP 50%',
                'amount' => 25_000_000,
                'due_date' => now()->addDays(7)->toDateString(),
            ])
            ->assertRedirect();

        $term = $project->paymentTerms()->firstOrFail();

        $this->assertSame('DP 50%', $term->label);
        $this->assertSame(25_000_000, $term->amount);
        $this->assertSame(PaymentTermStatus::UNPAID, $term->payment_status);
    }

    public function test_client_can_upload_proof_and_admin_can_verify(): void
    {
        Storage::fake('local');

        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $term = app(PaymentTermService::class)->create(
            $project,
            'DP 50%',
            25_000_000,
            now()->addDays(7)->toDateString(),
        );
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);

        $this->post(route('portal.terms.proof', ['token' => $token, 'term' => $term]), [
            'file' => UploadedFile::fake()->create('proof.jpg', 100, 'image/jpeg'),
        ])->assertRedirect();

        $term->refresh();

        $this->assertSame(PaymentTermStatus::PENDING, $term->payment_status);
        $this->assertNotNull($term->proof_file_id);
        $this->assertDatabaseHas('payment_transactions', [
            'payable_id' => $term->id,
            'gateway' => 'manual',
            'status' => 'PENDING',
        ]);

        $this->actingAs($user)
            ->post(route('projects.terms.verify', ['project' => $project, 'term' => $term]))
            ->assertRedirect();

        $this->assertSame(PaymentTermStatus::PAID, $term->fresh()->payment_status);
    }

    public function test_paid_change_request_is_applied_to_brief(): void
    {
        Storage::fake('local');

        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $briefs = app(BriefService::class);
        $briefs->ensure($project, $user->id);

        $changeRequest = $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::EO,
            'Tambah photobooth',
            2_500_000,
            $user->id,
        );

        $briefs->approve($changeRequest, ChangeRequestRequester::CLIENT);
        $changeRequest->refresh();

        $term = PaymentTerm::query()->findOrFail($changeRequest->payment_term_id);
        $terms = app(PaymentTermService::class);

        $terms->attachProof($term, UploadedFile::fake()->create('proof.jpg', 50, 'image/jpeg'));
        $terms->verifyManual($term);

        $changeRequest->refresh();
        $brief = $project->brief()->firstOrFail();

        $this->assertSame(ChangeRequestStatus::APPLIED, $changeRequest->status);
        $this->assertStringContainsString('Tambah photobooth', $brief->content);
    }
}
