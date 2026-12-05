<?php

declare(strict_types=1);

namespace App\Http\Controllers;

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
            'items' => [],
        ]);
    }
}
