<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\WhatsAppMessage;
use App\Services\MagicLinkService;
use App\WhatsApp\WhatsAppOutboxService;
use Carbon\Carbon;
use Illuminate\Console\Command;

final class QueueWhatsAppReminders extends Command
{
    protected $signature = 'whatsapp:reminders';

    protected $description = 'Queue H-7, H-1, and payment reminders to the WhatsApp outbox';

    public function handle(WhatsAppOutboxService $outbox): int
    {
        if (! config('whatsapp.reminders.enabled', true)) {
            $this->info('WhatsApp reminders are disabled.');

            return self::SUCCESS;
        }

        $today = Carbon::now('Asia/Jakarta')->startOfDay();
        $queued = 0;

        // Prefetch sekali agar tidak ada query di dalam loop per termin.
        $queuedKeys = WhatsAppMessage::query()
            ->withoutGlobalScope('organization')
            ->where('idempotency_key', 'like', 'wa:%')
            ->where('created_at', '>=', now()->subDays(60))
            ->pluck('idempotency_key')
            ->filter()
            ->flip();

        Organization::query()->each(function (Organization $organization) use ($outbox, $today, $queuedKeys, &$queued): void {
            $projects = EventProject::query()
                ->withoutGlobalScope('organization')
                ->where('organization_id', $organization->id)
                ->where('status', ProjectStatus::ACTIVE)
                ->with('paymentTerms')
                ->get();

            foreach ($projects as $project) {
                if (blank($project->client_phone) || $project->event_date === null) {
                    continue;
                }

                // Pengingat otomatis hanya untuk klien yang sudah memberikan
                // persetujuan eksplisit lewat portal.
                if ($project->whatsapp_consent_at === null) {
                    continue;
                }

                $link = null;
                $linkForProject = function () use (&$link, $project): string {
                    if ($link === null) {
                        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::CLIENT);
                        $link = app(MagicLinkService::class)->clientUrl($token);
                    }

                    return $link;
                };

                $daysUntil = (int) $today->diffInDays($project->event_date, false);

                foreach ([7, 1] as $reminderDay) {
                    if ($daysUntil !== $reminderDay) {
                        continue;
                    }

                    $key = "wa:event-reminder:h{$reminderDay}:{$project->id}:{$project->event_date->toDateString()}";

                    if ($queuedKeys->has($key)) {
                        continue;
                    }

                    $queuedKeys->put($key, true);

                    $outbox->queue(
                        $organization,
                        'event_reminder',
                        $project->client_phone,
                        [
                            'name' => $project->client_name,
                            'project' => $project->title,
                            'event_date' => $project->event_date->copy()->locale('id')->translatedFormat('l, j F Y'),
                            'link' => $linkForProject(),
                            'organization' => $organization->name,
                        ],
                        $project,
                        null,
                        null,
                        $key,
                    );

                    $queued += 1;
                }

                foreach ($project->paymentTerms as $term) {
                    if ($term->due_date === null || ! in_array($term->payment_status, [PaymentTermStatus::UNPAID, PaymentTermStatus::EXPIRED], true)) {
                        continue;
                    }

                    if ((int) $today->diffInDays($term->due_date, false) !== (int) config('whatsapp.reminders.payment_days_before_due', 3)) {
                        continue;
                    }

                    $key = "wa:payment-reminder:{$term->id}:{$term->due_date->toDateString()}";

                    if ($queuedKeys->has($key)) {
                        continue;
                    }

                    $queuedKeys->put($key, true);

                    $outbox->queue(
                        $organization,
                        'payment_reminder',
                        $project->client_phone,
                        [
                            'name' => $project->client_name,
                            'project' => $project->title,
                            'label' => $term->label,
                            'amount' => 'Rp '.number_format($term->amount, 0, ',', '.'),
                            'due_date' => $term->due_date->copy()->locale('id')->translatedFormat('j F Y'),
                            'link' => $linkForProject(),
                            'organization' => $organization->name,
                        ],
                        $project,
                        null,
                        null,
                        $key,
                    );

                    $queued += 1;
                }
            }
        });

        $this->info("Queued {$queued} WhatsApp reminder(s).");

        return self::SUCCESS;
    }
}
