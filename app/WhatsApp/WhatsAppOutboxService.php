<?php

declare(strict_types=1);

namespace App\WhatsApp;

use App\Jobs\SendWhatsAppMessage;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\User;
use App\Models\WhatsAppMessage;
use Carbon\CarbonInterface;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

final class WhatsAppOutboxService
{
    public function __construct(
        private readonly WhatsAppTemplateService $templates,
    ) {}

    /**
     * @param  array<string, string|int|null>  $data
     */
    public function queue(
        Organization $organization,
        string $templateKey,
        string $phone,
        array $data,
        ?EventProject $project = null,
        ?string $customBody = null,
        ?CarbonInterface $scheduledAt = null,
        ?string $idempotencyKey = null,
        ?User $user = null,
    ): WhatsAppMessage {
        if ($idempotencyKey !== null) {
            $existing = WhatsAppMessage::query()
                ->withoutGlobalScope('organization')
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing !== null) {
                return $existing;
            }
        }

        $message = $this->templates->render($templateKey, $data, $customBody);

        try {
            // Savepoint agar unique violation tidak meng-abort transaksi luar
            // saat berjalan di PostgreSQL.
            $record = DB::transaction(fn (): WhatsAppMessage => WhatsAppMessage::query()
                ->withoutGlobalScope('organization')
                ->create([
                    'organization_id' => $organization->id,
                    'project_id' => $project?->id,
                    'user_id' => $user?->id ?? auth()->id(),
                    'recipient_name' => $data['name'] ?? null,
                    'recipient_phone' => $this->normalizePhone($phone),
                    'template_key' => $templateKey,
                    'message' => $message,
                    'status' => WhatsAppMessage::STATUS_PENDING,
                    'gateway' => (string) config('whatsapp.driver', 'log'),
                    'idempotency_key' => $idempotencyKey,
                    'scheduled_at' => $scheduledAt,
                    'meta' => [
                        'data' => $data,
                        'project_title' => $project?->title,
                    ],
                ]));
        } catch (UniqueConstraintViolationException) {
            return WhatsAppMessage::query()
                ->withoutGlobalScope('organization')
                ->where('idempotency_key', $idempotencyKey)
                ->firstOrFail();
        }

        $job = SendWhatsAppMessage::dispatch($record->id);

        if ($scheduledAt !== null && $scheduledAt->isFuture()) {
            $job->delay($scheduledAt);
        }

        return $record;
    }

    public function retry(WhatsAppMessage $message): WhatsAppMessage
    {
        $message->forceFill([
            'status' => WhatsAppMessage::STATUS_PENDING,
            'last_error' => null,
        ])->save();

        SendWhatsAppMessage::dispatch($message->id);

        return $message;
    }

    public function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        if (str_starts_with($digits, '8')) {
            return '62'.$digits;
        }

        return $digits;
    }
}
