<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\Organization;
use App\Models\WhatsAppMessage;
use App\Services\CurrentOrganization;
use App\Services\MagicLinkService;
use App\WhatsApp\WhatsAppOutboxService;
use App\WhatsApp\WhatsAppTemplateService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

final class WhatsAppOutboxController extends Controller
{
    public function index(Request $request, WhatsAppTemplateService $templates): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeOutbox($request, $organization);

        $filters = $request->validate([
            'status' => ['nullable', 'string', Rule::in([
                WhatsAppMessage::STATUS_PENDING,
                WhatsAppMessage::STATUS_SENT,
                WhatsAppMessage::STATUS_FAILED,
            ])],
            'template' => ['nullable', 'string', 'max:60'],
        ]);

        $messages = WhatsAppMessage::query()
            ->where('organization_id', $organization->id)
            ->with('project:id,title')
            ->when(filled($filters['status'] ?? null), fn ($query) => $query->where('status', $filters['status']))
            ->when(filled($filters['template'] ?? null), fn ($query) => $query->where('template_key', $filters['template']))
            ->latest()
            ->paginate(25)
            ->withQueryString()
            ->through(fn (WhatsAppMessage $message): array => [
                'id' => $message->id,
                'recipient_name' => $message->recipient_name,
                'recipient_phone' => $message->recipient_phone,
                'template_key' => $message->template_key,
                'message' => $message->message,
                'status' => $message->status,
                'gateway' => $message->gateway,
                'attempts' => $message->attempts,
                'last_error' => $message->last_error,
                'project_title' => $message->project?->title,
                'scheduled_at' => $message->scheduled_at?->toIso8601String(),
                'scheduled_at_label' => $message->scheduled_at?->copy()->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d M Y, H:i'),
                'sent_at_label' => $message->sent_at?->copy()->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d M Y, H:i'),
                'created_at_label' => $message->created_at?->copy()->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d M Y, H:i'),
            ]);

        $manualTemplates = collect($templates->templates())
            ->reject(fn (array $template): bool => $template['key'] === 'payment_reminder')
            ->values()
            ->all();

        $projects = EventProject::query()
            ->whereIn('status', ['ACTIVE', 'DRAFT'])
            ->orderBy('event_date')
            ->get(['id', 'title', 'client_name', 'client_phone', 'status', 'event_date'])
            ->map(fn (EventProject $project): array => [
                'id' => $project->id,
                'title' => $project->title,
                'client_name' => $project->client_name,
                'client_phone' => $project->client_phone,
                'status' => $project->status->value,
                'event_date' => $project->event_date?->toDateString(),
            ])
            ->values()
            ->all();

        return Inertia::render('settings/whatsapp', [
            'messages' => $messages,
            'filters' => [
                'status' => $filters['status'] ?? '',
                'template' => $filters['template'] ?? '',
            ],
            'templates' => $manualTemplates,
            'projects' => $projects,
            'driver' => (string) config('whatsapp.driver', 'log'),
            'reminders_enabled' => (bool) config('whatsapp.reminders.enabled', true),
        ]);
    }

    public function store(
        Request $request,
        WhatsAppOutboxService $outbox,
        MagicLinkService $links,
    ): RedirectResponse {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeOutbox($request, $organization);

        $templateKeys = collect(config('whatsapp.templates', []))
            ->keys()
            ->reject(fn (string $key): bool => $key === 'payment_reminder')
            ->values()
            ->all();

        $data = $request->validate([
            'project_id' => ['required', 'uuid'],
            'template_key' => ['required', 'string', Rule::in($templateKeys)],
            'recipient_name' => ['nullable', 'string', 'max:150'],
            'recipient_phone' => ['required', 'string', 'max:30'],
            'custom_body' => ['nullable', 'string', 'max:1000', 'required_if:template_key,custom'],
            'scheduled_at' => ['nullable', 'date'],
        ]);

        $project = EventProject::query()
            ->where('organization_id', $organization->id)
            ->whereKey($data['project_id'])
            ->firstOrFail();

        $link = null;

        if (in_array($data['template_key'], ['portal_link', 'rundown_link', 'event_reminder'], true)) {
            $kind = $data['template_key'] === 'rundown_link' ? MagicLinkService::RUNDOWN : MagicLinkService::CLIENT;
            $token = $links->issue($project, $kind);
            $link = $kind === MagicLinkService::RUNDOWN ? $links->rundownUrl($token) : $links->clientUrl($token);
        }

        $scheduledAt = filled($data['scheduled_at'] ?? null) ? Carbon::parse($data['scheduled_at'], 'Asia/Jakarta') : null;

        if ($scheduledAt !== null && $scheduledAt->isPast()) {
            return back()->withErrors(['scheduled_at' => 'Jadwal kirim harus di masa depan.']);
        }

        $outbox->queue(
            $organization,
            $data['template_key'],
            $data['recipient_phone'],
            [
                'name' => $data['recipient_name'] ?: $project->client_name,
                'project' => $project->title,
                'event_date' => $project->event_date?->copy()->locale('id')->translatedFormat('l, j F Y') ?? '',
                'link' => $link ?? '',
                'organization' => $organization->name,
            ],
            $project,
            $data['custom_body'] ?? null,
            $scheduledAt,
            null,
            $request->user(),
        );

        return back()->with('success', 'Pesan WhatsApp masuk ke outbox.');
    }

    public function retry(
        Request $request,
        WhatsAppMessage $message,
        WhatsAppOutboxService $outbox,
    ): RedirectResponse {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeOutbox($request, $organization);
        abort_unless($message->organization_id === $organization->id, 404);

        $outbox->retry($message);

        return back()->with('success', 'Pesan WhatsApp dijadwalkan ulang.');
    }

    private function authorizeOutbox(Request $request, Organization $organization): void
    {
        $role = $request->user()->roleIn($organization);

        abort_unless($role?->canManageProject(), 403);
    }
}
