<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Throwable;

final class AuditLogger
{
    public function __construct(
        private readonly CurrentOrganization $currentOrganization,
    ) {}

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function log(
        string $action,
        ?Model $subject = null,
        array $metadata = [],
        ?User $user = null,
        ?string $organizationId = null,
        ?string $subjectLabel = null,
    ): ?AuditLog {
        try {
            $user ??= auth()->user();
            $organizationId ??= $this->currentOrganization->id()
                ?? $user?->currentOrganization?->id
                ?? $user?->organizations()->first()?->id;

            if ($organizationId === null && $subject !== null) {
                $organizationId = $subject->getAttribute('organization_id');
            }

            $request = app()->bound('request') ? request() : null;

            return AuditLog::query()->create([
                'organization_id' => $organizationId,
                'user_id' => $user?->getKey(),
                'action' => Str::limit($action, 118, ''),
                'subject_type' => $subject !== null ? $subject::class : null,
                'subject_id' => $subject?->getKey(),
                'subject_label' => $subjectLabel ?? ($subject !== null ? $this->labelFor($subject) : null),
                'ip_address' => $request?->ip(),
                'user_agent' => Str::limit((string) $request?->userAgent(), 250, ''),
                'metadata' => $metadata === [] ? null : $metadata,
            ]);
        } catch (Throwable $exception) {
            // An audit write must never take down the action it records.
            report($exception);

            return null;
        }
    }

    private function labelFor(Model $subject): ?string
    {
        foreach (['title', 'label', 'full_name', 'name', 'number'] as $attribute) {
            $value = $subject->getAttribute($attribute);

            if (is_string($value) && trim($value) !== '') {
                return Str::limit($value, 180, '…');
            }
        }

        return class_basename($subject).' '.$subject->getKey();
    }
}
