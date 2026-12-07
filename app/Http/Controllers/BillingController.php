<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\Organization;
use App\Payments\Enums\BillingInvoiceStatus;
use App\Payments\Enums\GatewayName;
use App\Payments\Models\BillingInvoice;
use App\Payments\Services\PaymentService;
use App\Services\CurrentOrganization;
use App\Services\PlanService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

final class BillingController extends Controller
{
    public function index(Request $request, PlanService $plans): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeBilling($request, $organization);

        $invoices = BillingInvoice::query()
            ->where('organization_id', $organization->id)
            ->with('payments')
            ->latest()
            ->paginate(20)
            ->withQueryString();

        $projects = EventProject::query()
            ->whereIn('status', ['DRAFT', 'ACTIVE'])
            ->orderBy('event_date')
            ->take(100)
            ->get(['id', 'title', 'status', 'event_date'])
            ->map(fn (EventProject $project): array => [
                'id' => $project->id,
                'title' => $project->title,
                'status' => $project->status->value,
                'event_date' => $project->event_date?->toDateString(),
            ])
            ->values();

        $projectTitles = EventProject::query()
            ->whereIn('id', $invoices->getCollection()->pluck('project_id')->filter()->unique()->values())
            ->pluck('title', 'id');

        return Inertia::render('settings/billing', [
            'plan' => $plans->plan($organization),
            'usage' => $plans->usage($organization),
            'plans' => collect(config('plans.plans'))
                ->map(fn (array $plan, string $key): array => [
                    'key' => $key,
                    'label' => $plan['label'],
                    'amount' => $plan['amount'],
                    'description' => $plan['description'],
                    'highlight' => (bool) ($plan['highlight'] ?? false),
                    'duration_days' => $plan['duration_days'],
                ])
                ->values()
                ->all(),
            'invoices' => $invoices->through(fn (BillingInvoice $invoice): array => [
                'id' => $invoice->id,
                'number' => $invoice->number,
                'type' => $invoice->type,
                'type_label' => $this->invoiceTypeLabel($invoice->type),
                'project_title' => $invoice->project_id !== null ? ($projectTitles[$invoice->project_id] ?? null) : null,
                'amount' => $invoice->amount,
                'due_date' => $invoice->due_date?->toDateString(),
                'status' => $invoice->status->value,
                'status_label' => $invoice->status->label(),
                'paid_at' => $invoice->paid_at?->toIso8601String(),
                'pdf_url' => route('billing.invoices.pdf', ['invoice' => $invoice->id]),
                'can_mark_paid' => $invoice->status === BillingInvoiceStatus::OPEN,
                'payment_url' => $this->latestPaymentUrl($invoice),
                'payment_instructions' => $this->latestPaymentInstructions($invoice),
            ]),
            'projects' => $projects,
            'selected_project_id' => $request->string('project')->toString(),
            'manual_instructions' => (string) config('plans.manual_instructions'),
            'midtrans_enabled' => filled(config('payments.midtrans.server_key')),
        ]);
    }

    public function checkout(Request $request, PaymentService $payments, PlanService $plans): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeBilling($request, $organization);

        $data = $request->validate([
            'plan' => ['required', 'string', Rule::in(array_keys(config('plans.plans', [])))],
            'project_id' => ['nullable', 'uuid'],
        ]);

        $planKey = $data['plan'];
        $plan = config("plans.plans.{$planKey}");
        $project = null;

        if ($plan['type'] === BillingInvoice::TYPE_PAY_PER_EVENT) {
            $project = EventProject::query()
                ->where('organization_id', $organization->id)
                ->whereKey($data['project_id'] ?? null)
                ->first();

            if ($project === null) {
                return back()->with('error', 'Pilih proyek yang akan diaktifkan dengan Pay-Per-Event.');
            }

            if ($plans->hasPaidEventCredit($organization, $project)) {
                return back()->with('error', 'Proyek ini sudah punya kredit Pay-Per-Event.');
            }
        }

        $periodStart = $plan['duration_days'] !== null ? now() : null;
        $periodEnd = $plan['duration_days'] !== null ? now()->addDays((int) $plan['duration_days']) : null;

        $invoice = BillingInvoice::query()->create([
            'organization_id' => $organization->id,
            'project_id' => $project?->id,
            'type' => $plan['type'],
            'amount' => $plan['amount'],
            'due_date' => now()->addDays(7)->toDateString(),
            'period_start' => $periodStart,
            'period_end' => $periodEnd,
            'meta' => [
                'plan_key' => $planKey,
                'organization_name' => $organization->name,
                'project_title' => $project?->title,
                'customer' => [
                    'first_name' => $request->user()->name,
                    'email' => $request->user()->email,
                ],
            ],
        ]);

        $gateway = filled(config('payments.midtrans.server_key'))
            ? GatewayName::MIDTRANS
            : GatewayName::MANUAL;

        try {
            $transaction = $payments->createPayment($invoice, $gateway);
        } catch (Throwable $exception) {
            report($exception);
            $transaction = $payments->createPayment($invoice, GatewayName::MANUAL);
        }

        if ($transaction->payment_url !== null) {
            return redirect()->away($transaction->payment_url);
        }

        return to_route('billing.index')
            ->with('success', 'Invoice '.$invoice->number.' dibuat.')
            ->with('billing_instructions', $this->latestPaymentInstructions($invoice));
    }

    public function finish(): RedirectResponse
    {
        return to_route('billing.index')
            ->with('success', 'Pembayaran selesai. Status invoice diperbarui setelah notifikasi Midtrans diterima.');
    }

    public function markPaid(Request $request, BillingInvoice $invoice, PaymentService $payments): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeBilling($request, $organization);
        abort_unless($invoice->organization_id === $organization->id, 404);

        if ($invoice->status === BillingInvoiceStatus::PAID) {
            return back()->with('success', 'Invoice ini sudah lunas.');
        }

        $transaction = $payments->createPayment($invoice, GatewayName::MANUAL);
        $payments->confirmManually($transaction, 'Dikonfirmasi oleh '.$request->user()->name);

        return back()->with('success', 'Invoice '.$invoice->number.' ditandai lunas.');
    }

    public function pdf(Request $request, BillingInvoice $invoice)
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeBilling($request, $organization);
        abort_unless($invoice->organization_id === $organization->id, 404);

        $project = $invoice->project_id !== null
            ? EventProject::query()->where('organization_id', $organization->id)->whereKey($invoice->project_id)->first()
            : null;

        $pdf = Pdf::loadView('billing.invoice-pdf', [
            'invoice' => $invoice,
            'organization' => $organization,
            'project' => $project,
            'typeLabel' => $this->invoiceTypeLabel($invoice->type),
        ])->setPaper('a4');

        return $pdf->download('invoice-'.$invoice->number.'.pdf');
    }

    private function authorizeBilling(Request $request, Organization $organization): void
    {
        $role = $request->user()->roleIn($organization);

        abort_unless($role?->canManageProject(), 403);
    }

    private function invoiceTypeLabel(string $type): string
    {
        return match ($type) {
            BillingInvoice::TYPE_PRO_MONTHLY => 'Pro Bulanan',
            BillingInvoice::TYPE_PRO_ANNUAL => 'Pro Tahunan',
            BillingInvoice::TYPE_PAY_PER_EVENT => 'Pay-Per-Event',
            default => 'Invoice Ravlo',
        };
    }

    private function latestPaymentUrl(BillingInvoice $invoice): ?string
    {
        return $invoice->payments
            ->sortByDesc('created_at')
            ->firstWhere('payment_url', '!=', null)
            ?->payment_url;
    }

    private function latestPaymentInstructions(BillingInvoice $invoice): ?string
    {
        $payment = $invoice->payments->sortByDesc('created_at')->first();
        $instructions = $payment?->raw_response['instructions'] ?? null;

        return is_string($instructions) ? $instructions : null;
    }
}
