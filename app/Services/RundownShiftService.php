<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use App\Models\RundownBroadcast;
use App\Models\RundownItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class RundownShiftService
{
    public function __construct(
        private readonly RealtimePublisher $realtime,
    ) {}

    /**
     * @return array<int, RundownItem>
     */
    public function shift(
        EventProject $project,
        string $fromItemId,
        int $minutes,
        int $userId,
        ?string $reason = null,
    ): array {
        if ($minutes === 0) {
            return $project->rundownItems()->get()->all();
        }

        $items = DB::transaction(function () use ($project, $fromItemId, $minutes): array {
            /** @var EventProject $locked */
            $locked = EventProject::query()
                ->withoutGlobalScope('organization')
                ->whereKey($project->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $from = $locked->rundownItems()->whereKey($fromItemId)->firstOrFail();

            if ($from->fixed_anchor) {
                throw ValidationException::withMessages([
                    'from_item_id' => 'Sesi fixed anchor tidak bisa digeser. Pilih sesi sebelumnya.',
                ]);
            }

            $nextAnchor = $locked->rundownItems()
                ->where('order_index', '>', $from->order_index)
                ->where('fixed_anchor', true)
                ->orderBy('order_index')
                ->first();

            $items = $locked->rundownItems()
                ->where('order_index', '>=', $from->order_index)
                ->when($nextAnchor !== null, fn ($query) => $query->where('order_index', '<', $nextAnchor->order_index))
                ->get();

            foreach ($items as $item) {
                $item->forceFill([
                    'scheduled_start' => $item->scheduled_start->copy()->addMinutes($minutes),
                    'scheduled_end' => $item->scheduled_end->copy()->addMinutes($minutes),
                ])->save();
            }

            $locked->increment('version');

            return $locked->rundownItems()->get()->all();
        });

        $this->realtime->publish($project->fresh());

        return $items;
    }

    public function broadcast(
        EventProject $project,
        string $message,
        string $severity,
        int $userId,
    ): RundownBroadcast {
        $broadcast = $project->broadcasts()->create([
            'message' => $message,
            'severity' => $severity,
            'created_by' => $userId,
            'expires_at' => now()->addHours(2),
        ]);

        $project->increment('version');
        $this->realtime->publish($project->fresh());

        return $broadcast;
    }
}
