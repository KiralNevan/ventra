<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Services\CurrentOrganization;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $canManage = $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN);

        $base = EventProject::query();

        $stats = [
            'total_projects' => (clone $base)->count(),
            'active_projects' => (clone $base)->where('status', ProjectStatus::ACTIVE)->count(),
            'upcoming_projects' => (clone $base)->whereDate('event_date', '>=', today())->count(),
            'contract_value' => $canManage ? (int) (clone $base)->sum('contract_value') : 0,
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
            'canManage' => $canManage,
        ]);
    }
}
