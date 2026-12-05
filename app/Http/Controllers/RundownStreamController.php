<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\MagicLinkService;
use App\Services\RundownPresenter;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class RundownStreamController extends Controller
{
    public function token(
        Request $request,
        string $token,
        MagicLinkService $links,
        RundownPresenter $presenter,
    ): StreamedResponse {
        $project = $links->findProject($token, MagicLinkService::RUNDOWN);

        abort_if($project === null, 404, 'Link rundown tidak valid atau sudah kedaluwarsa.');

        return $this->stream($request, $project, $presenter);
    }

    public function qr(
        Request $request,
        string $slug,
        MagicLinkService $links,
        RundownPresenter $presenter,
    ): StreamedResponse {
        $project = $links->findProjectByQrSlug($slug);

        abort_if($project === null, 404, 'QR rundown tidak valid.');

        return $this->stream($request, $project, $presenter);
    }

    private function stream(Request $request, EventProject $project, RundownPresenter $presenter): StreamedResponse
    {
        $maxSeconds = max(5, (int) config('realtime.sse.max_seconds', 25));
        $pollSeconds = max(1, (int) config('realtime.sse.poll_seconds', 2));
        $heartbeatSeconds = max(5, (int) config('realtime.sse.heartbeat_seconds', 10));
        $once = $request->boolean('once');

        return response()->stream(function () use ($project, $presenter, $maxSeconds, $pollSeconds, $heartbeatSeconds, $once): void {
            @set_time_limit(0);
            $startedAt = time();
            $lastVersion = null;
            $lastHeartbeat = time();

            echo "retry: 3000\n\n";

            while (true) {
                $project->refresh();

                if ($lastVersion !== $project->version) {
                    $lastVersion = $project->version;

                    echo 'id: '.$project->version."\n";
                    echo "event: snapshot\n";
                    echo 'data: '.json_encode([
                        'version' => $project->version,
                        'items' => $presenter->items($project, false),
                        'broadcast' => $presenter->activeBroadcast($project),
                    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n\n";

                    @ob_flush();
                    flush();
                } elseif (time() - $lastHeartbeat >= $heartbeatSeconds) {
                    echo ": heartbeat\n\n";
                    @ob_flush();
                    flush();
                    $lastHeartbeat = time();
                }

                if ($once || connection_aborted() || (time() - $startedAt) >= $maxSeconds) {
                    break;
                }

                sleep($pollSeconds);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream; charset=UTF-8',
            'Cache-Control' => 'no-cache, no-store',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
