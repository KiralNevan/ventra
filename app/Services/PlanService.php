<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\Organization;
use App\Payments\Models\BillingInvoice;
use Illuminate\Support\Facades\DB;

final class PlanService
{
    /**
     * @return array<string, mixed>
     */
    public function plan(Organization $organization): array
    {
        $tier = $this->effectiveTier($organization);
        $config = config("plans.tiers.{$tier}", config('plans.tiers.STARTER'));

        return [
            'tier' => $tier,
            'label' => $config['label'],
            'active_project_limit' => $config['active_project_limit'],
            'white_label' => $config['white_label'],
            'is_pro' => $tier === 'PRO',
            'expires_at' => $organization->plan_expires_at?->toIso8601String(),
            'expires_at_label' => $organization->plan_expires_at?->copy()->locale('id')->translatedFormat('d F Y'),
        ];
    }

    public function effectiveTier(Organization $organization): string
    {
        if ($organization->plan_tier !== 'PRO') {
            return 'STARTER';
        }

        if ($organization->plan_expires_at !== null && $organization->plan_expires_at->isPast()) {
            return 'STARTER';
        }

        return 'PRO';
    }

    /**
     * @return array<string, mixed>
     */
    public function usage(Organization $organization): array
    {
        $plan = $this->plan($organization);
        $activeCount = $this->activeProjectCount($organization);
        $limit = $plan['active_project_limit'];

        return [
            'plan' => $plan,
            'active_projects' => $activeCount,
            'active_limit' => $limit,
            'remaining' => $limit === null ? null : max(0, $limit - $activeCount),
            'total_projects' => EventProject::query()->where('organization_id', $organization->id)->count(),
            'ppe_credits' => BillingInvoice::query()
                ->where('organization_id', $organization->id)
                ->where('type', BillingInvoice::TYPE_PAY_PER_EVENT)
                ->where('status', 'PAID')
                ->count(),
        ];
    }

    public function whiteLabelEnabled(Organization $organization): bool
    {
        return (bool) ($this->plan($organization)['white_label'] ?? false);
    }

    public function activeProjectCount(Organization $organization): int
    {
        return EventProject::query()
            ->where('organization_id', $organization->id)
            ->where('status', ProjectStatus::ACTIVE)
            ->count();
    }

    public function canActivateProject(Organization $organization, EventProject $project): bool
    {
        if ($this->effectiveTier($organization) === 'PRO') {
            return true;
        }

        if ($this->hasPaidEventCredit($organization, $project)) {
            return true;
        }

        return $this->activeProjectCount($organization) < 1;
    }

    public function hasPaidEventCredit(Organization $organization, EventProject $project): bool
    {
        return BillingInvoice::query()
            ->where('organization_id', $organization->id)
            ->where('project_id', $project->id)
            ->where('type', BillingInvoice::TYPE_PAY_PER_EVENT)
            ->where('status', 'PAID')
            ->exists();
    }

    public function applyInvoice(BillingInvoice $invoice): void
    {
        // Dua invoice yang lunas hampir bersamaan tidak boleh saling
        // menimpa perpanjangan paket (lost update). Kunci baris organisasi
        // dan baca ulang expiry di dalam transaksi.
        DB::transaction(function () use ($invoice): void {
            $organization = Organization::query()
                ->whereKey($invoice->organization_id)
                ->lockForUpdate()
                ->first();

            if ($organization === null) {
                return;
            }

            if ($invoice->type === BillingInvoice::TYPE_PAY_PER_EVENT) {
                if ($invoice->project_id !== null) {
                    $project = EventProject::query()
                        ->withoutGlobalScope('organization')
                        ->where('organization_id', $organization->id)
                        ->whereKey($invoice->project_id)
                        ->first();

                    if ($project !== null && $project->status === ProjectStatus::DRAFT) {
                        $project->forceFill(['status' => ProjectStatus::ACTIVE])->save();
                    }
                }

                return;
            }

            $days = $invoice->type === BillingInvoice::TYPE_PRO_ANNUAL ? 365 : 30;
            $base = $organization->plan_expires_at !== null && $organization->plan_expires_at->isFuture()
                ? $organization->plan_expires_at->copy()
                : now();

            $organization->forceFill([
                'plan_tier' => 'PRO',
                'plan_expires_at' => $base->addDays($days),
            ])->save();
        });
    }
}
