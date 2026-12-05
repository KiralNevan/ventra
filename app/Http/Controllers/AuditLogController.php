<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Services\CurrentOrganization;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $role = $request->user()->roleIn($organization);

        abort_unless($role?->canManageProject(), 403);

        $filters = $request->validate([
            'action' => ['nullable', 'string', 'max:80'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $logs = AuditLog::query()
            ->where('organization_id', $organization->id)
            ->with('user:id,name,email')
            ->when(filled($filters['action'] ?? null), fn ($query) => $query->where('action', 'like', '%'.$filters['action'].'%'))
            ->when(filled($filters['from'] ?? null), fn ($query) => $query->whereDate('created_at', '>=', $filters['from']))
            ->when(filled($filters['to'] ?? null), fn ($query) => $query->whereDate('created_at', '<=', $filters['to']))
            ->latest()
            ->paginate(30)
            ->withQueryString()
            ->through(fn (AuditLog $log): array => [
                'id' => $log->id,
                'action' => $log->action,
                'subject_label' => $log->subject_label,
                'subject_type' => $log->subject_type !== null ? class_basename($log->subject_type) : null,
                'subject_id' => $log->subject_id,
                'ip_address' => $log->ip_address,
                'user' => $log->user === null ? null : [
                    'name' => $log->user->name,
                    'email' => $log->user->email,
                ],
                'status' => $log->metadata['status'] ?? null,
                'metadata' => $log->metadata,
                'created_at' => $log->created_at?->toIso8601String(),
                'created_at_label' => $log->created_at?->copy()->locale('id')->translatedFormat('d M Y, H:i'),
            ]);

        return Inertia::render('settings/audit', [
            'logs' => $logs,
            'filters' => [
                'action' => $filters['action'] ?? '',
                'from' => $filters['from'] ?? '',
                'to' => $filters['to'] ?? '',
            ],
        ]);
    }
}
