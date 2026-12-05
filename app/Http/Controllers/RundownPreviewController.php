<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\RundownItem;
use App\Services\MagicLinkService;
use Inertia\Inertia;
use Inertia\Response;

final class RundownPreviewController extends Controller
{
    public function show(string $token, MagicLinkService $links): Response
    {
        $project = $links->findProject($token, MagicLinkService::RUNDOWN);

        abort_if($project === null, 404, 'Link rundown tidak valid atau sudah kedaluwarsa.');

        return Inertia::render('rundown/show', [
            'project' => [
                'title' => $project->title,
                'event_date' => $project->event_date?->toDateString(),
                'venue' => $project->venue,
                'status' => $project->status->value,
                'status_label' => $project->status->label(),
                'timezone' => $project->timezone,
            ],
            'items' => $project->rundownItems()
                ->get()
                ->map(fn (RundownItem $item): array => [
                    'id' => $item->id,
                    'session_name' => $item->session_name,
                    'start' => $item->scheduled_start?->copy()->timezone($project->timezone)->format('H:i'),
                    'end' => $item->scheduled_end?->copy()->timezone($project->timezone)->format('H:i'),
                    'target_roles' => $item->target_roles ?? ['ALL'],
                    'fixed_anchor' => $item->fixed_anchor,
                    'notes' => $item->notes,
                    'item_status' => $item->item_status,
                ])
                ->all(),
        ]);
    }
}
