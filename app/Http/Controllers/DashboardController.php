<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Enums\PaymentTermStatus;
use App\Enums\ProjectStatus;
use App\Models\CrewMember;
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

        $readiness = EventProject::query()
            ->with([
                'rundownItems:id,project_id,item_status',
                'crewAssignments:id,project_id,crew_member_id',
                'crewAssignments.crewMember:id,full_name',
            ])
            ->where('status', ProjectStatus::ACTIVE)
            ->whereDate('event_date', '>=', $todayDate)
            ->orderBy('event_date')
            ->take(5)
            ->get()
            ->map(fn (EventProject $project): array => $this->readinessPayload($project, $today))
            ->values()
            ->all();

        $calendarEvents = EventProject::query()
            ->with([
                'rundownItems:id,project_id,item_status',
                'crewAssignments:id,project_id,crew_member_id',
                'crewAssignments.crewMember:id,full_name',
            ])
            ->whereDate('event_date', '>=', $today->copy()->startOfMonth()->subMonth()->toDateString())
            ->whereDate('event_date', '<=', $today->copy()->startOfMonth()->addMonths(3)->endOfMonth()->toDateString())
            ->orderBy('event_date')
            ->take(200)
            ->get()
            ->map(fn (EventProject $project): array => $this->calendarPayload($project, $today))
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
                'crew_members' => CrewMember::query()
                    ->whereHas('assignments', fn ($query) => $query->whereIn(
                        'project_id',
                        EventProject::query()->where('status', ProjectStatus::ACTIVE)->select('id'),
                    ))
                    ->count(),
            ],
            'payment' => $canManage ? $this->paymentPayload($today) : null,
            'actions' => $this->actionPayload($today, $canManage),
            'readiness' => $readiness,
            'calendarEvents' => $calendarEvents,
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function actionPayload(Carbon $today, bool $canManage): array
    {
        $actions = [];

        if ($canManage) {
            $overdue = PaymentTerm::query()
                ->whereIn('project_id', EventProject::query()->select('id'))
                ->whereIn('payment_status', [PaymentTermStatus::UNPAID, PaymentTermStatus::EXPIRED])
                ->whereDate('due_date', '<', $today->toDateString())
                ->with('project:id,title')
                ->orderBy('due_date')
                ->take(2)
                ->get();

            foreach ($overdue as $term) {
                $actions[] = [
                    'kind' => 'payment_overdue',
                    'severity' => 100,
                    'title' => 'Tagihan lewat jatuh tempo',
                    'project' => $term->project?->title ?? 'Proyek',
                    'href' => route('projects.show', $term->project_id),
                    'amount' => (int) $term->amount,
                    'days' => max(1, (int) $term->due_date?->diffInDays($today, false)),
                ];
            }

            $pending = PaymentTerm::query()
                ->whereIn('project_id', EventProject::query()->select('id'))
                ->where('payment_status', PaymentTermStatus::PENDING)
                ->with('project:id,title')
                ->orderBy('due_date')
                ->take(2)
                ->get();

            foreach ($pending as $term) {
                $actions[] = [
                    'kind' => 'payment_pending',
                    'severity' => 60,
                    'title' => 'Verifikasi pembayaran',
                    'project' => $term->project?->title ?? 'Proyek',
                    'href' => route('projects.show', $term->project_id),
                    'amount' => (int) $term->amount,
                ];
            }
        }

        $upcoming = EventProject::query()
            ->where('status', ProjectStatus::ACTIVE)
            ->whereDate('event_date', '>=', $today->toDateString())
            ->whereDate('event_date', '<=', $today->copy()->addDays(14)->toDateString())
            ->withCount([
                'rundownItems as rundown_total_count',
                'rundownItems as rundown_done_count' => fn ($query) => $query->where('item_status', 'DONE'),
                'crewAssignments as crew_total_count',
            ])
            ->orderBy('event_date')
            ->get();

        foreach ($upcoming as $project) {
            $days = (int) $today->diffInDays($project->event_date, false);
            $total = (int) $project->rundown_total_count;
            $done = (int) $project->rundown_done_count;
            $readiness = $total > 0 ? (int) round($done / $total * 100) : 0;

            if ($days <= 7 && $readiness < 60) {
                $actions[] = [
                    'kind' => $total === 0 ? 'rundown_missing' : 'rundown_low',
                    'severity' => 90,
                    'title' => $total === 0 ? 'Rundown belum dibuat' : 'Rundown belum siap',
                    'project' => $project->title,
                    'href' => route('projects.show', $project->id),
                    'readiness' => $readiness,
                    'days' => $days,
                ];

                continue;
            }

            if ($days <= 14 && (int) $project->crew_total_count === 0) {
                $actions[] = [
                    'kind' => 'crew_missing',
                    'severity' => 50,
                    'title' => 'Kru belum ditugaskan',
                    'project' => $project->title,
                    'href' => route('projects.show', $project->id),
                    'days' => $days,
                ];
            }
        }

        usort($actions, static fn (array $first, array $second): int => $second['severity'] <=> $first['severity']);

        return array_map(static function (array $action): array {
            unset($action['severity']);

            return $action;
        }, array_slice($actions, 0, 5));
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
    private function readinessPayload(EventProject $project, Carbon $today): array
    {
        $total = $project->rundownItems->count();
        $done = $project->rundownItems->where('item_status', 'DONE')->count();
        $inProgress = $project->rundownItems->where('item_status', 'IN_PROGRESS')->count();

        return [
            'id' => $project->id,
            'title' => $project->title,
            'short_title' => Str::limit($project->title, 16, '…'),
            'event_date' => $project->event_date?->toDateString(),
            'days_until' => $project->event_date !== null ? (int) $today->diffInDays($project->event_date, false) : 0,
            'total' => $total,
            'done' => $done,
            'in_progress' => $inProgress,
            'pending' => max(0, $total - $done - $inProgress),
            'readiness' => $total > 0 ? (int) round($done / $total * 100) : 0,
            'crew_count' => $project->crewAssignments->count(),
            'crew_initials' => $project->crewAssignments
                ->take(3)
                ->map(fn ($assignment): string => $this->initials($assignment->crewMember?->full_name ?? 'Kru'))
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function calendarPayload(EventProject $project, Carbon $today): array
    {
        $total = $project->rundownItems->count();
        $done = $project->rundownItems->where('item_status', 'DONE')->count();
        $inProgress = $project->rundownItems->where('item_status', 'IN_PROGRESS')->count();

        return [
            'id' => $project->id,
            'title' => $project->title,
            'client_name' => $project->client_name,
            'venue' => $project->venue,
            'description' => $project->description !== null ? Str::limit($project->description, 140) : null,
            'event_date' => $project->event_date?->toDateString(),
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'days_until' => $project->event_date !== null ? (int) $today->diffInDays($project->event_date, false) : 0,
            'readiness' => $total > 0 ? (int) round($done / $total * 100) : 0,
            'rundown_total' => $total,
            'rundown_done' => $done,
            'rundown_live' => $inProgress,
            'rundown_pending' => max(0, $total - $done - $inProgress),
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
