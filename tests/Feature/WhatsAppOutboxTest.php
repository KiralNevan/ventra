<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\MembershipRole;
use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Jobs\SendWhatsAppMessage;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\User;
use App\Models\WhatsAppMessage;
use App\WhatsApp\WhatsAppOutboxService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class WhatsAppOutboxTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_view_outbox(): void
    {
        [$owner] = $this->userWithOrganization();
        $this->projectFor($owner, organization: $this->currentOrganization($owner));

        $this->actingAs($owner)
            ->get(route('whatsapp.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/whatsapp')
                ->has('templates')
                ->has('projects', 1));
    }

    public function test_show_director_cannot_view_outbox(): void
    {
        [$owner, $organization] = $this->userWithOrganization();

        $showDirector = User::factory()->create();
        $organization->memberships()->create([
            'user_id' => $showDirector->id,
            'role' => MembershipRole::SHOW_DIRECTOR,
        ]);

        $this->actingAs($showDirector)->get(route('whatsapp.index'))->assertForbidden();
    }

    public function test_owner_can_queue_portal_link(): void
    {
        Queue::fake();
        config(['whatsapp.driver' => 'log']);

        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $this->actingAs($owner)->post(route('whatsapp.store'), [
            'project_id' => $project->id,
            'template_key' => 'portal_link',
            'recipient_name' => 'Klien Demo',
            'recipient_phone' => '08123456789',
        ])->assertRedirect();

        $message = WhatsAppMessage::query()->withoutGlobalScope('organization')->firstOrFail();

        $this->assertSame($organization->id, $message->organization_id);
        $this->assertSame('628123456789', $message->recipient_phone);
        $this->assertSame(WhatsAppMessage::STATUS_PENDING, $message->status);
        $this->assertStringContainsString($project->title, $message->message);
        $this->assertStringContainsString('/p/', $message->message);
        Queue::assertPushed(SendWhatsAppMessage::class);
    }

    public function test_send_job_marks_log_message_as_sent(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        config(['whatsapp.driver' => 'log']);

        $message = app(WhatsAppOutboxService::class)->queue(
            $organization,
            'custom',
            '081200000001',
            ['name' => 'Test'],
            $project,
            'Halo dari test',
        );

        SendWhatsAppMessage::dispatchSync($message->id);

        $message->refresh();
        $this->assertSame(WhatsAppMessage::STATUS_SENT, $message->status);
        $this->assertNotNull($message->sent_at);
        $this->assertStringStartsWith('log-', (string) $message->external_id);
        $this->assertSame(1, $message->attempts);
    }

    public function test_reminder_command_queues_h7_and_payment_once(): void
    {
        Queue::fake();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:00:00', 'Asia/Jakarta'));

        [$owner, $organization] = $this->userWithOrganization();

        $project = EventProject::query()->withoutGlobalScope('organization')->create([
            'organization_id' => $organization->id,
            'created_by' => $owner->id,
            'title' => 'Acara Reminder',
            'client_name' => 'Klien Reminder',
            'client_phone' => '08123456789',
            'event_date' => now('Asia/Jakarta')->addDays(7)->toDateString(),
            'venue' => 'Venue Reminder',
            'contract_value' => 10_000_000,
            'status' => ProjectStatus::ACTIVE,
            'timezone' => 'Asia/Jakarta',
            'whatsapp_consent_at' => now('Asia/Jakarta'),
        ]);

        $project->paymentTerms()->create([
            'label' => 'DP',
            'amount' => 5_000_000,
            'due_date' => now('Asia/Jakarta')->addDays(3)->toDateString(),
            'payment_status' => PaymentTermStatus::UNPAID,
        ]);

        $this->artisan('whatsapp:reminders')->assertSuccessful();

        $this->assertDatabaseCount('whatsapp_messages', 2);

        $this->artisan('whatsapp:reminders')->assertSuccessful();

        $this->assertDatabaseCount('whatsapp_messages', 2);

        Queue::assertPushed(SendWhatsAppMessage::class, 2);

        Carbon::setTestNow();
    }

    public function test_reminder_command_skips_projects_without_whatsapp_consent(): void
    {
        Queue::fake();
        Carbon::setTestNow(Carbon::parse('2026-12-05 09:00:00', 'Asia/Jakarta'));

        [$owner, $organization] = $this->userWithOrganization();

        $project = EventProject::query()->withoutGlobalScope('organization')->create([
            'organization_id' => $organization->id,
            'created_by' => $owner->id,
            'title' => 'Acara Tanpa Consent',
            'client_name' => 'Klien Tanpa Consent',
            'client_phone' => '08123456789',
            'event_date' => now('Asia/Jakarta')->addDays(7)->toDateString(),
            'venue' => 'Venue Reminder',
            'contract_value' => 10_000_000,
            'status' => ProjectStatus::ACTIVE,
            'timezone' => 'Asia/Jakarta',
        ]);

        $project->paymentTerms()->create([
            'label' => 'DP',
            'amount' => 5_000_000,
            'due_date' => now('Asia/Jakarta')->addDays(3)->toDateString(),
            'payment_status' => PaymentTermStatus::UNPAID,
        ]);

        $this->artisan('whatsapp:reminders')->assertSuccessful();

        $this->assertDatabaseCount('whatsapp_messages', 0);
        Queue::assertNothingPushed();

        Carbon::setTestNow();
    }

    private function currentOrganization(User $user): Organization
    {
        return $user->currentOrganization;
    }
}
