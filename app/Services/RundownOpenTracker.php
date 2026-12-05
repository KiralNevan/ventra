<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use App\Models\RundownOpen;
use Illuminate\Http\Request;

final class RundownOpenTracker
{
    public function track(EventProject $project, string $token, Request $request): ?RundownOpen
    {
        $tokenHash = hash('sha256', $token);
        $ipHash = hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'));

        $recent = RundownOpen::query()
            ->withoutGlobalScope('organization')
            ->where('project_id', $project->id)
            ->where('token_hash', $tokenHash)
            ->where('ip_hash', $ipHash)
            ->where('opened_at', '>=', now()->subMinutes(30))
            ->exists();

        if ($recent) {
            return null;
        }

        return RundownOpen::query()
            ->withoutGlobalScope('organization')
            ->create([
                'organization_id' => $project->organization_id,
                'project_id' => $project->id,
                'token_hash' => $tokenHash,
                'ip_hash' => $ipHash,
                'user_agent' => mb_substr((string) $request->userAgent(), 0, 250),
                'opened_at' => now(),
                'meta' => ['path' => $request->path()],
            ]);
    }
}
