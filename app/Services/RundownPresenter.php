<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use App\Models\RundownItem;

final class RundownPresenter
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function items(EventProject $project, bool $includeNotes = true): array
    {
        return $project->rundownItems()
            ->get()
            ->map(fn (RundownItem $item): array => [
                'id' => $item->id,
                'order_index' => $item->order_index,
                'session_name' => $item->session_name,
                'start' => $item->scheduled_start?->copy()->timezone($project->timezone)->format('H:i'),
                'end' => $item->scheduled_end?->copy()->timezone($project->timezone)->format('H:i'),
                'target_roles' => $item->target_roles ?? ['ALL'],
                'fixed_anchor' => $item->fixed_anchor,
                'notes' => $includeNotes ? $item->notes : null,
                'item_status' => $item->item_status,
            ])
            ->all();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function activeBroadcast(EventProject $project): ?array
    {
        $broadcast = $project->broadcasts()
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->latest()
            ->first();

        if ($broadcast === null) {
            return null;
        }

        return [
            'id' => $broadcast->id,
            'message' => $broadcast->message,
            'severity' => $broadcast->severity,
            'created_at' => $broadcast->created_at?->toIso8601String(),
        ];
    }
}
