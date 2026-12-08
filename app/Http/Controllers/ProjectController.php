<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Enums\ProjectStatus;
use App\Models\ChangeRequest;
use App\Models\CrewAssignment;
use App\Models\CrewMember;
use App\Models\EventProject;
use App\Models\ExpenseItem;
use App\Models\File;
use App\Models\Organization;
use App\Models\PaymentTerm;
use App\Models\RundownItem;
use App\Services\CurrentOrganization;
use App\Services\MagicLinkService;
use App\Services\PlanService;
use App\Services\ProfitService;
use App\Services\ProjectFileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

final class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $organization = app(CurrentOrganization::class)->require();
        $canManage = $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN);

        $projects = EventProject::query()
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('client_name', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('event_date')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (EventProject $project): array => $this->summary($project, $canManage));

        return Inertia::render('projects/index', [
            'projects' => $projects,
            'filters' => ['search' => $search],
            'canManage' => $canManage,
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('create', EventProject::class);

        return Inertia::render('projects/create');
    }

    public function store(Request $request, MagicLinkService $links): RedirectResponse
    {
        Gate::authorize('create', EventProject::class);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'client_name' => ['required', 'string', 'max:150'],
            'client_phone' => ['required', 'string', 'max:30'],
            'event_date' => ['required', 'date'],
            'venue' => ['nullable', 'string', 'max:255'],
            'contract_value' => ['nullable', 'integer', 'min:0'],
            'description' => ['nullable', 'string', 'max:2000'],
            'portal_pin' => ['nullable', 'digits:4'],
        ]);

        $organization = app(CurrentOrganization::class)->require();
        $pin = $data['portal_pin'] ?? null;
        unset($data['portal_pin']);

        $project = EventProject::create([
            ...$data,
            'organization_id' => $organization->id,
            'created_by' => $request->user()->id,
            'contract_value' => $data['contract_value'] ?? 0,
            'status' => ProjectStatus::DRAFT,
            'timezone' => 'Asia/Jakarta',
            'portal_pin_hash' => filled($pin) ? Hash::make((string) $pin) : null,
        ]);

        $tokens = $links->issueBoth($project);

        return to_route('projects.show', $project)
            ->with('success', 'Proyek berhasil dibuat.')
            ->with('client_url', $links->clientUrl($tokens[MagicLinkService::CLIENT]))
            ->with('rundown_url', $links->rundownUrl($tokens[MagicLinkService::RUNDOWN]));
    }

    public function show(Request $request, EventProject $project): Response
    {
        Gate::authorize('view', $project);

        $organization = app(CurrentOrganization::class)->require();
        $canManage = $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN);

        $fileUrls = app(ProjectFileService::class);
        $projectFiles = $project->files()
            ->latest()
            ->get()
            ->map(fn (File $file): array => [
                'id' => $file->id,
                'category' => $file->category,
                'name' => $file->original_name,
                'mime_type' => $file->mime_type,
                'size' => $file->size,
                'url' => $fileUrls->downloadUrl($file),
            ])
            ->all();

        $rundownItems = $project->rundownItems()
            ->get()
            ->map(fn (RundownItem $item): array => $this->rundownItem($project, $item))
            ->all();

        $sourceProjects = EventProject::query()
            ->whereKeyNot($project->getKey())
            ->orderByDesc('event_date')
            ->take(10)
            ->get()
            ->map(fn (EventProject $source): array => [
                'id' => $source->id,
                'title' => $source->title,
                'event_date' => $source->event_date?->toDateString(),
            ])
            ->all();

        $brief = $project->brief()->first();

        $terms = $project->paymentTerms()
            ->with('proofFile')
            ->get()
            ->map(fn (PaymentTerm $term): array => [
                'id' => $term->id,
                'label' => $term->label,
                'amount' => $term->amount,
                'due_date' => $term->due_date?->toDateString(),
                'status' => $term->payment_status->value,
                'status_label' => $term->payment_status->label(),
                'proof_url' => $term->proofFile !== null ? $fileUrls->downloadUrl($term->proofFile) : null,
                'can_verify' => $term->payment_status->value === 'PENDING',
                'can_delete' => $term->payment_status->value !== 'PAID',
            ])
            ->all();

        $changeRequests = $project->changeRequests()
            ->with('paymentTerm')
            ->get()
            ->map(fn (ChangeRequest $changeRequest): array => [
                'id' => $changeRequest->id,
                'description' => $changeRequest->description,
                'extra_fee' => $changeRequest->extra_fee,
                'status' => $changeRequest->status->value,
                'status_label' => $changeRequest->status->label(),
                'requested_by' => $changeRequest->requested_by->value,
                'can_approve' => $changeRequest->status->value === 'PENDING_EO',
                'can_set_fee' => in_array($changeRequest->status->value, ['PENDING_EO', 'PENDING_CLIENT', 'APPROVED'], true),
                'payment_status' => $changeRequest->paymentTerm?->payment_status->value,
                'payment_status_label' => $changeRequest->paymentTerm?->payment_status->label(),
            ])
            ->all();

        $crewMembers = CrewMember::query()
            ->orderBy('full_name')
            ->get()
            ->map(fn (CrewMember $member): array => [
                'id' => $member->id,
                'full_name' => $member->full_name,
                'skill_role' => $member->skill_role,
                'default_fee' => $member->default_fee,
            ])
            ->all();

        $crewAssignments = $project->crewAssignments()
            ->with('crewMember')
            ->get()
            ->map(fn (CrewAssignment $assignment): array => [
                'id' => $assignment->id,
                'crew_name' => $assignment->crewMember?->full_name,
                'crew_role' => $assignment->crewMember?->skill_role,
                'agreed_fee' => $assignment->agreed_fee,
                'transport_allowance' => $assignment->transport_allowance,
                'checked_in_at' => $assignment->checked_in_at?->toIso8601String(),
            ])
            ->all();

        $expenses = $project->expenses()
            ->latest()
            ->get()
            ->map(fn (ExpenseItem $expense): array => [
                'id' => $expense->id,
                'category' => $expense->category,
                'vendor_name' => $expense->vendor_name,
                'amount' => $expense->amount,
                'notes' => $expense->notes,
            ])
            ->all();

        if (! $canManage) {
            $projectFiles = [];
            $sourceProjects = [];
            $terms = [];
            $changeRequests = [];
            $crewMembers = [];
            $crewAssignments = [];
            $expenses = [];
        }

        return Inertia::render('projects/show', [
            'project' => $this->detail($project, $canManage),
            'files' => $projectFiles,
            'rundownItems' => $rundownItems,
            'sourceProjects' => $sourceProjects,
            'canManage' => $canManage,
            'quota' => $canManage ? app(PlanService::class)->usage($organization) : null,
            'brief' => $brief === null ? null : [
                'content' => $brief->content,
                'status' => $brief->status->value,
                'status_label' => $brief->status->label(),
                'version' => $brief->version,
                'locked_at' => $brief->locked_at?->toIso8601String(),
                'is_locked' => $brief->isLocked(),
            ],
            'terms' => $terms,
            'changeRequests' => $changeRequests,
            'crewMembers' => $crewMembers,
            'crewAssignments' => $crewAssignments,
            'expenses' => $expenses,
            'profit' => $canManage
                ? app(ProfitService::class)->summary($project)
                : [
                    'revenue' => 0,
                    'change_request_revenue' => 0,
                    'crew_cost' => 0,
                    'expense_cost' => 0,
                    'cost' => 0,
                    'profit' => 0,
                    'cash_in' => 0,
                    'margin_percent' => 0,
                ],
        ]);
    }

    public function update(Request $request, EventProject $project): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'client_name' => ['required', 'string', 'max:150'],
            'client_phone' => ['required', 'string', 'max:30'],
            'event_date' => ['required', 'date'],
            'venue' => ['nullable', 'string', 'max:255'],
            'contract_value' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::enum(ProjectStatus::class)],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $organization = app(CurrentOrganization::class)->require();
        $nextStatus = ProjectStatus::from($data['status']);

        if ($nextStatus === ProjectStatus::ACTIVE && $project->status !== ProjectStatus::ACTIVE) {
            $plans = app(PlanService::class);

            // Baca kuota dan tulis status di dalam satu transaksi dengan lock
            // pada baris organisasi, agar dua aktivasi paralel tidak sama-sama
            // lolos pengecekan kuota.
            $activated = DB::transaction(function () use ($organization, $project, $plans): bool {
                Organization::query()
                    ->whereKey($organization->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if (! $plans->canActivateProject($organization->refresh(), $project)) {
                    return false;
                }

                $project->forceFill(['status' => ProjectStatus::ACTIVE])->save();

                return true;
            });

            if (! $activated) {
                return back()
                    ->with('error', 'Kuota proyek aktif paket Starter sudah habis. Aktifkan acara ini dengan Pay-Per-Event atau upgrade ke Pro.')
                    ->with('upgrade_url', route('billing.index', ['project' => $project->id]));
            }
        }

        $project->update([
            ...Arr::except($data, ['contract_value']),
            'contract_value' => $data['contract_value'] ?? 0,
        ]);

        return back()->with('success', 'Proyek diperbarui.');
    }

    public function destroy(EventProject $project): RedirectResponse
    {
        Gate::authorize('delete', $project);

        $project->delete();

        return to_route('projects.index')->with('success', 'Proyek diarsipkan.');
    }

    public function complete(EventProject $project): RedirectResponse
    {
        Gate::authorize('update', $project);

        $project->forceFill(['status' => ProjectStatus::COMPLETED])->save();

        return back()->with('success', 'Proyek ditandai selesai. Profit final sudah dihitung.');
    }

    public function rotateTokens(EventProject $project, MagicLinkService $links): RedirectResponse
    {
        Gate::authorize('update', $project);

        $tokens = DB::transaction(function () use ($project, $links): array {
            $links->revokeAll($project);
            $tokens = $links->issueBoth($project);
            $links->rotateRundownQrSlug($project);

            return $tokens;
        });

        return back()
            ->with('success', 'Link portal dan rundown diperbarui.')
            ->with('client_url', $links->clientUrl($tokens[MagicLinkService::CLIENT]))
            ->with('rundown_url', $links->rundownUrl($tokens[MagicLinkService::RUNDOWN]));
    }

    /**
     * @return array<string, mixed>
     */
    private function summary(EventProject $project, bool $canManage = true): array
    {
        return [
            'id' => $project->id,
            'title' => $project->title,
            'client_name' => $project->client_name,
            'event_date' => $project->event_date?->toDateString(),
            'venue' => $project->venue,
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'contract_value' => $canManage ? $project->contract_value : 0,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function detail(EventProject $project, bool $canManage = true): array
    {
        return [
            ...$this->summary($project, $canManage),
            'client_phone' => $project->client_phone,
            'description' => $project->description,
            'timezone' => $project->timezone,
            'version' => $project->version,
            'has_portal_pin' => $project->hasPortalPin(),
            'token_expires_at' => $project->token_expires_at?->toIso8601String(),
            'rundown_qr_expires_at' => $project->rundown_qr_expires_at?->toIso8601String(),
            'created_at' => $project->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function rundownItem(EventProject $project, RundownItem $item): array
    {
        return [
            'id' => $item->id,
            'order_index' => $item->order_index,
            'session_name' => $item->session_name,
            'start' => $item->scheduled_start?->copy()->timezone($project->timezone)->format('H:i'),
            'end' => $item->scheduled_end?->copy()->timezone($project->timezone)->format('H:i'),
            'target_roles' => $item->target_roles ?? ['ALL'],
            'fixed_anchor' => $item->fixed_anchor,
            'notes' => $item->notes,
            'item_status' => $item->item_status,
        ];
    }
}
