<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\PaymentTerm;
use App\Services\CurrentOrganization;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

final class DashboardController extends Controller
{
    private const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    public function __invoke(Request $request): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $role = $request->user()->roleIn($organization);
        $canManage = $role !== null && in_array($role, [MembershipRole::OWNER, MembershipRole::ADMIN], true);

        $now = Carbon::now('Asia/Jakarta');
        $today = $now->copy()->startOfDay();
        $todayDate = $today->toDateString();

        $base = EventProject::query();
        $totalProjects = (clone $base)->count();

        $statusCounts = (clone $base)
            ->select('status')
            ->selectRaw('count(*) as aggregate')
            ->groupBy('status')
            ->get()
            ->mapWithKeys(fn (EventProject $project): array => [$project->status->value => (int) $project->aggregate]);

        $statusBreakdown = collect([ProjectStatus::ACTIVE, ProjectStatus::COMPLETED, ProjectStatus::DRAFT, ProjectStatus::CANCELLED])
            ->map(function (ProjectStatus $status) use ($statusCounts, $totalProjects): array {
                $count = (int) ($statusCounts[$status->value] ?? 0);

                return [
                    'status' => $status->value,
                    'label' => $status->label(),
                    'count' => $count,
                    'percent' => $totalProjects > 0 ? (int) round($count / $totalProjects * 100) : 0,
                ];
            })
            ->values()
            ->all();

        $readiness = EventProject::query()
            ->with(['rundownItems:id,project_id,item_status'])
            ->where('status', ProjectStatus::ACTIVE)
            ->whereDate('event_date', '>=', $todayDate)
            ->orderBy('event_date')
            ->take(7)
            ->get()
            ->map(fn (EventProject $project): array => $this->readinessPayload($project))
            ->values()
            ->all();

        $timeline = EventProject::query()
            ->with([
                'rundownItems:id,project_id,item_status',
                'crewAssignments:id,project_id,crew_member_id',
                'crewAssignments.crewMember:id,full_name',
            ])
            ->whereDate('event_date', '>=', $today->copy()->subDays(7)->toDateString())
            ->whereDate('event_date', '<=', $today->copy()->addDays(60)->toDateString())
            ->orderBy('event_date')
            ->take(10)
            ->get()
            ->map(fn (EventProject $project): array => $this->timelinePayload($project, $today))
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'organization' => $organization->only(['id', 'name', 'slug', 'plan_tier']),
            'today' => $todayDate,
            'todayLabel' => $today->copy()->locale('id')->translatedFormat('l, j F Y'),
            'roleLabel' => $role?->label() ?? 'Anggota',
            'canManage' => $canManage,
            'stats' => [
                'total_projects' => $totalProjects,
                'active_projects' => (clone $base)->where('status', ProjectStatus::ACTIVE)->count(),
                'upcoming_projects' => (clone $base)
                    ->whereDate('event_date', '>=', $todayDate)
                    ->where('status', '!=', ProjectStatus::CANCELLED)
                    ->count(),
                'contract_value' => $canManage ? (int) (clone $base)->sum('contract_value') : 0,
            ],
            'payment' => $canManage ? $this->paymentPayload($today) : null,
            'statusBreakdown' => $statusBreakdown,
            'readiness' => $readiness,
            'timeline' => $timeline,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function paymentPayload(Carbon $today): array
    {
        $projectIds = EventProject::query()->select('id');
        $terms = PaymentTerm::query()->whereIn('project_id', $projectIds);

        $billed = (int) (clone $terms)->sum('amount');
        $collected = (int) (clone $terms)->where('payment_status', PaymentTermStatus::PAID)->sum('amount');
        $pending = (int) (clone $terms)->where('payment_status', PaymentTermStatus::PENDING)->sum('amount');

        $trendStart = $today->copy()->startOfMonth()->subMonths(5);
        $bookedByMonth = EventProject::query()
            ->where('created_at', '>=', $trendStart)
            ->get(['created_at', 'contract_value'])
            ->groupBy(fn (EventProject $project): string => $project->created_at->copy()->timezone('Asia/Jakarta')->format('Y-m'))
            ->map(fn ($projects): int => (int) $projects->sum('contract_value'));

        $paidByMonth = (clone $terms)
            ->whereNotNull('paid_at')
            ->where('paid_at', '>=', $trendStart)
            ->get(['paid_at', 'amount'])
            ->groupBy(fn (PaymentTerm $term): string => $term->paid_at->copy()->timezone('Asia/Jakarta')->format('Y-m'))
            ->map(fn ($paymentTerms): int => (int) $paymentTerms->sum('amount'));

        $trend = [];

        for ($index = 0; $index < 6; $index += 1) {
            $monthStart = $trendStart->copy()->addMonths($index)->startOfMonth();
            $key = $monthStart->format('Y-m');

            $trend[] = [
                'label' => self::MONTH_LABELS[$monthStart->month - 1],
                'booked' => (int) ($bookedByMonth[$key] ?? 0),
                'paid' => (int) ($paidByMonth[$key] ?? 0),
            ];
        }

        return [
            'billed_total' => $billed,
            'collected_total' => $collected,
            'outstanding_total' => max(0, $billed - $collected),
            'pending_total' => $pending,
            'collection_rate' => $billed > 0 ? (int) round($collected / $billed * 100) : 0,
            'trend' => $trend,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function readinessPayload(EventProject $project): array
    {
        $total = $project->rundownItems->count();
        $done = $project->rundownItems->where('item_status', 'DONE')->count();
        $inProgress = $project->rundownItems->where('item_status', 'IN_PROGRESS')->count();

        return [
            'id' => $project->id,
            'title' => $project->title,
            'short_title' => Str::limit($project->title, 16, '…'),
            'event_date' => $project->event_date?->toDateString(),
            'total' => $total,
            'done' => $done,
            'in_progress' => $inProgress,
            'pending' => max(0, $total - $done - $inProgress),
            'readiness' => $total > 0 ? (int) round($done / $total * 100) : 0,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function timelinePayload(EventProject $project, Carbon $today): array
    {
        $total = $project->rundownItems->count();
        $done = $project->rundownItems->where('item_status', 'DONE')->count();

        return [
            'id' => $project->id,
            'title' => $project->title,
            'client_name' => $project->client_name,
            'event_date' => $project->event_date?->toDateString(),
            'created_at' => $project->created_at?->toDateString(),
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'days_until' => $project->event_date !== null ? (int) $today->diffInDays($project->event_date, false) : 0,
            'readiness' => $total > 0 ? (int) round($done / $total * 100) : 0,
            'rundown_total' => $total,
            'crew_count' => $project->crewAssignments->count(),
            'crew_initials' => $project->crewAssignments
                ->take(3)
                ->map(fn ($assignment): string => $this->initials($assignment->crewMember?->full_name ?? 'Kru'))
                ->values()
                ->all(),
        ];
    }

    private function initials(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];
        $initials = '';

        foreach (array_slice($parts, 0, 2) as $part) {
            $initials .= mb_strtoupper(mb_substr($part, 0, 1));
        }

        return $initials !== '' ? $initials : 'KR';
    }
}
