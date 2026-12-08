<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Models\AuditLog;
use App\Models\EventProject;
use App\Models\Organization;
use App\Models\WhatsAppMessage;
use App\Services\CurrentOrganization;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class DataExportController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeExport($request, $organization);

        $projects = EventProject::query()
            ->orderByDesc('event_date')
            ->get(['id', 'title', 'event_date'])
            ->map(fn (EventProject $project): array => [
                'id' => $project->id,
                'title' => $project->title,
                'event_date' => $project->event_date?->toDateString(),
            ]);

        return Inertia::render('settings/data', [
            'projects' => $projects,
            'retention_months' => (int) config('data.retention_months', 12),
            'counts' => [
                'projects' => EventProject::query()->where('organization_id', $organization->id)->count(),
                'audit_logs' => AuditLog::query()->where('organization_id', $organization->id)->count(),
                'whatsapp_messages' => WhatsAppMessage::query()->where('organization_id', $organization->id)->count(),
            ],
        ]);
    }

    public function projects(Request $request): StreamedResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeExport($request, $organization);

        $projects = EventProject::query()
            ->orderByDesc('event_date')
            ->cursor();

        return $this->csv('proyek-ravlo.csv', [
            'ID', 'Judul', 'Klien', 'Telepon', 'Tanggal Acara', 'Venue', 'Nilai Kontrak', 'Status', 'Dibuat',
        ], $projects->map(fn (EventProject $project): array => [
            $project->id,
            $this->safeCsv($project->title),
            $this->safeCsv($project->client_name),
            $this->safeCsv($project->client_phone),
            $project->event_date?->toDateString(),
            $this->safeCsv($project->venue),
            $project->contract_value,
            $project->status->value,
            $project->created_at?->toIso8601String(),
        ]));
    }

    public function audit(Request $request): StreamedResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeExport($request, $organization);

        $logs = AuditLog::query()
            ->where('organization_id', $organization->id)
            ->with('user:id,name,email')
            ->latest()
            ->lazy(500);

        return $this->csv('audit-log-ravlo.csv', [
            'Waktu', 'Aktor', 'Email', 'Aksi', 'Subjek', 'Status', 'IP',
        ], $logs->map(fn (AuditLog $log): array => [
            $log->created_at?->toIso8601String(),
            $this->safeCsv($log->user?->name),
            $this->safeCsv($log->user?->email),
            $log->action,
            $this->safeCsv($log->subject_label),
            $log->metadata['status'] ?? null,
            $log->ip_address,
        ]));
    }

    public function whatsapp(Request $request): StreamedResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeExport($request, $organization);

        $messages = WhatsAppMessage::query()
            ->where('organization_id', $organization->id)
            ->latest()
            ->cursor();

        return $this->csv('wa-outbox-ravlo.csv', [
            'Dibuat', 'Penerima', 'Nomor', 'Template', 'Status', 'Gateway', 'Percobaan', 'Terkirim', 'Error',
        ], $messages->map(fn (WhatsAppMessage $message): array => [
            $message->created_at?->toIso8601String(),
            $this->safeCsv($message->recipient_name),
            $this->safeCsv($message->recipient_phone),
            $message->template_key,
            $message->status,
            $message->gateway,
            $message->attempts,
            $message->sent_at?->toIso8601String(),
            $this->safeCsv($message->last_error),
        ]));
    }

    public function rundown(Request $request, EventProject $project): StreamedResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeExport($request, $organization);
        abort_unless($project->organization_id === $organization->id, 404);

        $items = $project->rundownItems()->get();

        return $this->csv('rundown-'.(Str::slug($project->title) ?: $project->id).'.csv', [
            'Urutan', 'Sesi', 'Mulai', 'Selesai', 'Role', 'Fixed Anchor', 'Status', 'Catatan',
        ], $items->map(fn ($item): array => [
            $item->order_index,
            $this->safeCsv($item->session_name),
            $item->scheduled_start?->copy()->timezone($project->timezone)->format('Y-m-d H:i'),
            $item->scheduled_end?->copy()->timezone($project->timezone)->format('Y-m-d H:i'),
            implode(', ', $item->target_roles ?? []),
            $item->fixed_anchor ? 'Ya' : 'Tidak',
            $item->item_status,
            $this->safeCsv($item->notes),
        ]));
    }

    /**
     * @param  array<int, string>  $headers
     * @param  iterable<int, array<int, mixed>>  $rows
     */
    private function csv(string $filename, array $headers, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($headers, $rows): void {
            $output = fopen('php://output', 'w');

            if ($output === false) {
                return;
            }

            // UTF-8 BOM so Excel opens Indonesian characters correctly.
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, $headers);

            foreach ($rows as $row) {
                fputcsv($output, $row);
            }

            fclose($output);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store',
        ]);
    }

    private function safeCsv(?string $value): string
    {
        $value ??= '';

        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@'], true)) {
            return "'".$value;
        }

        return $value;
    }

    private function authorizeExport(Request $request, Organization $organization): void
    {
        $role = $request->user()->roleIn($organization);

        abort_unless($role !== null && in_array($role, [MembershipRole::OWNER, MembershipRole::ADMIN], true), 403);
    }
}
