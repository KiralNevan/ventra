<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Services\CurrentOrganization;
use Inertia\Inertia;
use Inertia\Response;

final class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $organization = app(CurrentOrganization::class)->require();

        $base = EventProject::query();

        $stats = [
            'total_projects' => (clone $base)->count(),
            'active_projects' => (clone $base)->where('status', ProjectStatus::ACTIVE)->count(),
            'upcoming_projects' => (clone $base)->whereDate('event_date', '>=', today())->count(),
            'contract_value' => (int) (clone $base)->sum('contract_value'),
        ];

        $recentProjects = (clone $base)
            ->orderBy('event_date')
            ->take(5)
            ->get()
            ->map(fn (EventProject $project): array => [
                'id' => $project->id,
                'title' => $project->title,
                'client_name' => $project->client_name,
                'event_date' => $project->event_date?->toDateString(),
                'venue' => $project->venue,
                'status' => $project->status->value,
                'status_label' => $project->status->label(),
            ])
            ->all();

        return Inertia::render('dashboard', [
            'organization' => $organization->only(['id', 'name', 'slug', 'plan_tier']),
            'stats' => $stats,
            'recentProjects' => $recentProjects,
        ]);
    }
}
