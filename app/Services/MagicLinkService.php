<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use App\Models\MagicLink;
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
        $this->assertType($type);

        $plain = Str::random(64);
        $expiresAt = now()->addDays($days);

        $project->magicLinks()->create([
            'type' => $type,
            'token_hash' => hash('sha256', $plain),
            'expires_at' => $expiresAt,
        ]);

        // Kolom lama dipertahankan sebagai snapshot link terbaru untuk
        // tampilan halaman proyek. Validasi token memakai tabel magic_links
        // sehingga link lama tetap berlaku sampai kedaluwarsa.
        $column = $type === self::CLIENT ? 'client_token_hash' : 'rundown_token_hash';

        $project->forceFill([
            $column => hash('sha256', $plain),
            'token_expires_at' => $expiresAt,
        ])->save();

        return $plain;
    }

    public function revokeAll(EventProject $project): void
    {
        $project->magicLinks()
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);
    }

    public function findProject(string $plain, string $type): ?EventProject
    {
        $this->assertType($type);

        return MagicLink::query()
            ->with('project')
            ->where('type', $type)
            ->where('token_hash', hash('sha256', $plain))
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first()
            ?->project;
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
        if (filled($project->rundown_qr_slug)
            && $project->rundown_qr_expires_at !== null
            && $project->rundown_qr_expires_at->isFuture()) {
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

        $expiresAt = $project->event_date->copy()->addDays(7)->endOfDay();

        if ($expiresAt->isPast()) {
            $expiresAt = now()->addDay();
        }

        $project->forceFill([
            'rundown_qr_slug' => $slug,
            'rundown_qr_expires_at' => $expiresAt,
        ])->save();

        return $slug;
    }

    public function findProjectByQrSlug(string $slug): ?EventProject
    {
        return EventProject::query()
            ->withoutGlobalScope('organization')
            ->where('rundown_qr_slug', $slug)
            ->where('rundown_qr_expires_at', '>', now())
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

    private function assertType(string $type): void
    {
        if (! in_array($type, [self::CLIENT, self::RUNDOWN], true)) {
            throw new InvalidArgumentException("Token type {$type} tidak dikenal.");
        }
    }
}
