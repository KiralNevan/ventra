<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\PaymentTerm;
use App\Models\RundownOpen;
use App\Models\User;
use App\Models\WhatsAppMessage;
use App\Payments\Enums\BillingInvoiceStatus;
use App\Payments\Models\BillingInvoice;
use App\Services\CurrentOrganization;
use App\Services\PlanService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class AnalyticsController extends Controller
{
    public function index(Request $request, PlanService $plans): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeAnalytics($request, $organization);

        $today = Carbon::now('Asia/Jakarta')->startOfDay();
        $since = $today->copy()->subDays(29);

        $opens = RundownOpen::query()
            ->where('organization_id', $organization->id)
            ->where('opened_at', '>=', $since)
            ->get(['project_id', 'ip_hash', 'opened_at']);

        $series = collect(range(13, 0))
            ->map(function (int $daysAgo) use ($opens, $today): array {
                $day = $today->copy()->subDays($daysAgo);
                $count = $opens->filter(fn (RundownOpen $open): bool => $open->opened_at->copy()->timezone('Asia/Jakarta')->isSameDay($day))->count();

                return [
                    'date' => $day->toDateString(),
                    'label' => $day->copy()->locale('id')->translatedFormat('d M'),
                    'count' => $count,
                ];
            })
            ->values()
            ->all();

        $projectTitles = EventProject::query()
            ->whereIn('id', $opens->pluck('project_id')->unique()->values())
            ->pluck('title', 'id');

        $topProjects = $opens
            ->groupBy('project_id')
            ->map(fn ($projectOpens, string $projectId): array => [
                'project_id' => $projectId,
                'title' => $projectTitles[$projectId] ?? 'Proyek',
                'opens' => $projectOpens->count(),
            ])
            ->sortByDesc('opens')
            ->take(6)
            ->values()
            ->all();

        $projectIds = EventProject::query()->select('id');
        $billed = (int) PaymentTerm::query()->whereIn('project_id', $projectIds)->sum('amount');
        $collected = (int) PaymentTerm::query()
            ->whereIn('project_id', $projectIds)
            ->where('payment_status', 'PAID')
            ->sum('amount');

        $wa = WhatsAppMessage::query()
            ->where('organization_id', $organization->id)
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $paidInvoices = BillingInvoice::query()
            ->where('organization_id', $organization->id)
            ->where('status', BillingInvoiceStatus::PAID)
            ->get(['amount']);

        return Inertia::render('settings/analytics', [
            'period_days' => 30,
            'summary' => [
                'total_projects' => EventProject::query()->where('organization_id', $organization->id)->count(),
                'active_projects' => EventProject::query()->where('organization_id', $organization->id)->where('status', ProjectStatus::ACTIVE)->count(),
                'completed_projects' => EventProject::query()->where('organization_id', $organization->id)->where('status', ProjectStatus::COMPLETED)->count(),
                'rundown_opens' => $opens->count(),
                'unique_viewers' => $opens->pluck('ip_hash')->unique()->count(),
                'billed_total' => $billed,
                'collected_total' => $collected,
                'outstanding_total' => max(0, $billed - $collected),
                'wa_sent' => (int) ($wa[WhatsAppMessage::STATUS_SENT] ?? 0),
                'wa_failed' => (int) ($wa[WhatsAppMessage::STATUS_FAILED] ?? 0),
                'wa_pending' => (int) ($wa[WhatsAppMessage::STATUS_PENDING] ?? 0),
                'invoice_paid_total' => (int) $paidInvoices->sum('amount'),
                'invoice_paid_count' => $paidInvoices->count(),
            ],
            'opens_series' => $series,
            'top_projects' => $topProjects,
            'plan' => $plans->plan($organization),
        ]);
    }

    private function authorizeAnalytics(Request $request, Organization $organization): void
    {
        /** @var User $user */
        $user = $request->user();
        $role = $user->roleIn($organization);

        abort_unless($role?->canManageProject(), 403);
    }
}
