<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use Illuminate\Support\Facades\Redis;
use Throwable;

final class RealtimePublisher
{
    public function __construct(
        private readonly RundownPresenter $presenter,
    ) {}

    public function publish(EventProject $project): void
    {
        if (! config('realtime.rust.enabled', false)) {
            return;
        }

        try {
            $payload = [
                'project_id' => $project->id,
                'event' => 'snapshot',
                'data' => [
                    'version' => $project->version,
                    'items' => $this->presenter->items($project, false),
                    'broadcast' => $this->presenter->activeBroadcast($project),
                ],
            ];

            Redis::connection()->publish(
                'ventra:events',
                json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
