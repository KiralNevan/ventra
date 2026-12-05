<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;

final class ProfitService
{
    /**
     * @return array<string, int|float>
     */
    public function summary(EventProject $project): array
    {
        $changeRequestRevenue = (int) $project->changeRequests()
            ->whereIn('status', ['APPROVED', 'PAID', 'APPLIED'])
            ->sum('extra_fee');

        $revenue = (int) $project->contract_value + $changeRequestRevenue;

        $crewCost = (int) $project->crewAssignments()
            ->selectRaw('COALESCE(SUM(agreed_fee + transport_allowance), 0) as total')
            ->value('total');

        $expenseCost = (int) $project->expenses()->sum('amount');
        $cashIn = (int) $project->paymentTerms()
            ->where('payment_status', 'PAID')
            ->sum('amount');

        $cost = $crewCost + $expenseCost;
        $profit = $revenue - $cost;

        return [
            'revenue' => $revenue,
            'change_request_revenue' => $changeRequestRevenue,
            'crew_cost' => $crewCost,
            'expense_cost' => $expenseCost,
            'cost' => $cost,
            'profit' => $profit,
            'cash_in' => $cashIn,
            'margin_percent' => $revenue > 0 ? round(($profit / $revenue) * 100, 1) : 0,
        ];
    }
}
