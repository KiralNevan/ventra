<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\WhatsAppMessage;
use App\WhatsApp\WhatsAppManager;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;
use Throwable;

final class SendWhatsAppMessage implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 3;

    public function __construct(
        public readonly string $messageId,
    ) {}

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [60, 300, 900];
    }

    public function handle(WhatsAppManager $manager): void
    {
        $message = WhatsAppMessage::query()
            ->withoutGlobalScope('organization')
            ->whereKey($this->messageId)
            ->first();

        if ($message === null || $message->status === WhatsAppMessage::STATUS_SENT) {
            return;
        }

        $message->increment('attempts');

        $externalId = $manager->driver($message->gateway)->send($message);

        $message->forceFill([
            'status' => WhatsAppMessage::STATUS_SENT,
            'external_id' => $externalId,
            'sent_at' => now(),
            'last_error' => null,
        ])->save();
    }

    public function failed(Throwable $exception): void
    {
        WhatsAppMessage::query()
            ->withoutGlobalScope('organization')
            ->whereKey($this->messageId)
            ->update([
                'status' => WhatsAppMessage::STATUS_FAILED,
                'last_error' => Str::limit($exception->getMessage(), 1000),
            ]);
    }
}
