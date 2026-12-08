<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ChangeRequestRequester;
use App\Enums\ChangeRequestStatus;
use App\Enums\PaymentTermStatus;
use App\Models\ChangeRequest;
use App\Models\EventProject;
use App\Models\PaymentTerm;
use App\Services\BriefService;
use App\Services\MagicLinkService;
use App\Services\OrganizationBranding;
use App\Services\PaymentTermService;
use App\Services\ProjectFileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

final class ClientPortalController extends Controller
{
    public function show(Request $request, string $token, MagicLinkService $links): Response
    {
        $project = $this->findProject($token, $links);

        if ($project->hasPortalPin() && ! $request->session()->get($this->sessionKey($project))) {
            return Inertia::render('portal/pin', [
                'token' => $token,
                'project' => $this->publicSummary($project),
            ]);
        }

        $files = app(ProjectFileService::class);
        $brief = $project->brief()->first();
        $contract = $project->files()->where('category', 'contract')->latest()->first();
        $organization = $project->organization;

        return Inertia::render('portal/show', [
            'token' => $token,
            'organization' => $organization !== null
                ? app(OrganizationBranding::class)->for($organization)
                : null,
            'project' => $this->publicSummary($project),
            'brief' => $brief === null ? null : [
                'content' => $brief->content,
                'status' => $brief->status->value,
                'status_label' => $brief->status->label(),
                'version' => $brief->version,
                'locked_at' => $brief->locked_at?->toIso8601String(),
                'is_locked' => $brief->isLocked(),
            ],
            'terms' => $project->paymentTerms()
                ->with('proofFile')
                ->get()
                ->map(fn (PaymentTerm $term): array => [
                    'id' => $term->id,
                    'label' => $term->label,
                    'amount' => $term->amount,
                    'due_date' => $term->due_date?->toDateString(),
                    'status' => $term->payment_status->value,
                    'status_label' => $term->payment_status->label(),
                    'proof_url' => $term->proofFile !== null ? $files->downloadUrl($term->proofFile) : null,
                    'can_upload' => in_array($term->payment_status, [PaymentTermStatus::UNPAID, PaymentTermStatus::EXPIRED], true),
                ])
                ->all(),
            'changeRequests' => $project->changeRequests()
                ->get()
                ->map(fn (ChangeRequest $changeRequest): array => [
                    'id' => $changeRequest->id,
                    'description' => $changeRequest->description,
                    'extra_fee' => $changeRequest->extra_fee,
                    'status' => $changeRequest->status->value,
                    'status_label' => $changeRequest->status->label(),
                    'requested_by' => $changeRequest->requested_by->value,
                    'can_approve' => $changeRequest->status === ChangeRequestStatus::PENDING_CLIENT,
                ])
                ->all(),
            'contract' => [
                'has_file' => $contract !== null,
                'url' => $contract !== null ? $files->downloadUrl($contract) : null,
                'accepted_at' => $project->contract_accepted_at?->toIso8601String(),
            ],
            'whatsappConsent' => [
                'granted' => $project->whatsapp_consent_at !== null,
                'at' => $project->whatsapp_consent_at?->toIso8601String(),
            ],
            'paymentInstructions' => (string) config('payments.manual.instructions'),
        ]);
    }

    public function unlock(Request $request, string $token, MagicLinkService $links): RedirectResponse
    {
        $project = $this->findProject($token, $links);

        if (! $project->hasPortalPin()) {
            return to_route('portal.show', ['token' => $token]);
        }

        $request->validate([
            'pin' => ['required', 'digits:4'],
        ]);

        $limiterKey = 'portal-pin:'.hash('sha256', $token);

        if (RateLimiter::tooManyAttempts($limiterKey, 5)) {
            throw ValidationException::withMessages([
                'pin' => 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.',
            ]);
        }

        if (! Hash::check((string) $request->input('pin'), (string) $project->portal_pin_hash)) {
            RateLimiter::hit($limiterKey, 900);

            throw ValidationException::withMessages([
                'pin' => 'PIN tidak sesuai.',
            ]);
        }

        RateLimiter::clear($limiterKey);

        $request->session()->put($this->sessionKey($project), true);

        return to_route('portal.show', ['token' => $token]);
    }

    public function lockBrief(
        Request $request,
        string $token,
        MagicLinkService $links,
        BriefService $briefs,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        $briefs->lock($project);

        return back()->with('success', 'Brief berhasil dikunci.');
    }

    public function createChangeRequest(
        Request $request,
        string $token,
        MagicLinkService $links,
        BriefService $briefs,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        $data = $request->validate([
            'description' => ['required', 'string', 'max:5000'],
        ]);

        $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::CLIENT,
            $data['description'],
            0,
        );

        return back()->with('success', 'Change request diajukan ke EO.');
    }

    public function approveChangeRequest(
        Request $request,
        string $token,
        ChangeRequest $changeRequest,
        MagicLinkService $links,
        BriefService $briefs,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        abort_unless($changeRequest->project_id === $project->id, 404);

        $briefs->approve($changeRequest, ChangeRequestRequester::CLIENT);

        return back()->with('success', 'Change request disetujui.');
    }

    public function acceptContract(
        Request $request,
        string $token,
        MagicLinkService $links,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        $project->forceFill([
            'contract_accepted_at' => $project->contract_accepted_at ?? now(),
            'contract_accepted_ip' => $request->ip(),
        ])->save();

        return back()->with('success', 'Kontrak disetujui.');
    }

    public function recordWhatsAppConsent(
        Request $request,
        string $token,
        MagicLinkService $links,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        $data = $request->validate([
            'consent' => ['required', 'boolean'],
        ]);

        if ((bool) $data['consent']) {
            $project->forceFill([
                'whatsapp_consent_at' => $project->whatsapp_consent_at ?? now(),
                'whatsapp_consent_ip' => $request->ip(),
            ])->save();

            return back()->with('success', 'Persetujuan notifikasi WhatsApp dicatat.');
        }

        $project->forceFill([
            'whatsapp_consent_at' => null,
            'whatsapp_consent_ip' => null,
        ])->save();

        return back()->with('success', 'Persetujuan notifikasi WhatsApp dicabut.');
    }

    public function uploadProof(
        Request $request,
        string $token,
        PaymentTerm $term,
        MagicLinkService $links,
        PaymentTermService $terms,
    ): RedirectResponse {
        $project = $this->findProject($token, $links);
        $this->ensureUnlocked($request, $project);

        abort_unless($term->project_id === $project->id, 404);

        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp'],
        ]);

        $terms->attachProof($term, $request->file('file'));

        return back()->with('success', 'Bukti transfer diunggah. Menunggu verifikasi EO.');
    }

    /**
     * Portal yang memakai PIN hanya boleh mengubah data setelah sesi
     * di-unlock. Tanpa guard ini, PIN hanya menyembunyikan tampilan.
     */
    private function ensureUnlocked(Request $request, EventProject $project): void
    {
        if (! $project->hasPortalPin()) {
            return;
        }

        abort_unless(
            $request->session()->get($this->sessionKey($project)) === true,
            403,
            'Portal terkunci. Masukkan PIN terlebih dahulu.',
        );
    }

    private function findProject(string $token, MagicLinkService $links): EventProject
    {
        $project = $links->findProject($token, MagicLinkService::CLIENT);

        abort_if($project === null, 404, 'Link portal tidak valid atau sudah kedaluwarsa.');

        return $project;
    }

    /**
     * @return array<string, mixed>
     */
    private function publicSummary(EventProject $project): array
    {
        return [
            'title' => $project->title,
            'client_name' => $project->client_name,
            'event_date' => $project->event_date?->toDateString(),
            'venue' => $project->venue,
            'contract_value' => $project->contract_value,
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'timezone' => $project->timezone,
        ];
    }

    private function sessionKey(EventProject $project): string
    {
        return 'portal.unlocked.'.$project->id;
    }
}
