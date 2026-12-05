<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use Illuminate\Support\Str;
use InvalidArgumentException;

final class MagicLinkService
{
    public const CLIENT = 'client';

    public const RUNDOWN = 'rundown';

    /**
     * @return array{client: string, rundown: string}
     */
    public function issueBoth(EventProject $project, int $days = 30): array
    {
        return [
            self::CLIENT => $this->issue($project, self::CLIENT, $days),
            self::RUNDOWN => $this->issue($project, self::RUNDOWN, $days),
        ];
    }

    public function issue(EventProject $project, string $type, int $days = 30): string
    {
        $plain = Str::random(64);
        $column = $this->column($type);

        $project->forceFill([
            $column => hash('sha256', $plain),
            'token_expires_at' => now()->addDays($days),
        ])->save();

        return $plain;
    }

    public function findProject(string $plain, string $type): ?EventProject
    {
        $column = $this->column($type);

        return EventProject::query()
            ->withoutGlobalScope('organization')
            ->where($column, hash('sha256', $plain))
            ->where('token_expires_at', '>', now())
            ->first();
    }

    public function clientUrl(string $plain): string
    {
        return route('portal.show', ['token' => $plain]);
    }

    public function rundownUrl(string $plain): string
    {
        return route('rundown.show', ['token' => $plain]);
    }

    public function ensureRundownQrSlug(EventProject $project): string
    {
        if (filled($project->rundown_qr_slug)) {
            return (string) $project->rundown_qr_slug;
        }

        return $this->rotateRundownQrSlug($project);
    }

    public function rotateRundownQrSlug(EventProject $project): string
    {
        do {
            $slug = Str::random(48);
        } while (EventProject::query()
            ->withoutGlobalScope('organization')
            ->where('rundown_qr_slug', $slug)
            ->exists());

        $project->forceFill(['rundown_qr_slug' => $slug])->save();

        return $slug;
    }

    public function findProjectByQrSlug(string $slug): ?EventProject
    {
        return EventProject::query()
            ->withoutGlobalScope('organization')
            ->where('rundown_qr_slug', $slug)
            ->first();
    }

    public function qrRundownUrl(string $slug): string
    {
        return route('rundown.qr.show', ['slug' => $slug]);
    }

    public function qrSnapshotUrl(string $slug): string
    {
        return route('rundown.qr.snapshot', ['slug' => $slug]);
    }

    private function column(string $type): string
    {
        return match ($type) {
            self::CLIENT => 'client_token_hash',
            self::RUNDOWN => 'rundown_token_hash',
            default => throw new InvalidArgumentException("Token type {$type} tidak dikenal."),
        };
    }
}
