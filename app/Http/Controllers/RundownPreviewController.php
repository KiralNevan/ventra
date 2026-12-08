<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\MagicLinkService;
use App\Services\OrganizationBranding;
use App\Services\RealtimeTokenService;
use App\Services\RundownOpenTracker;
use App\Services\RundownPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class RundownPreviewController extends Controller
{
    public function show(
        Request $request,
        string $token,
        MagicLinkService $links,
        RundownPresenter $presenter,
        RundownOpenTracker $opens,
    ): Response {
        $project = $links->findProject($token, MagicLinkService::RUNDOWN);

        abort_if($project === null, 404, 'Link rundown tidak valid atau sudah kedaluwarsa.');

        $opens->track($project, $token, $request);

        return $this->render(
            $project,
            $token,
            $presenter,
            route('rundown.snapshot', ['token' => $token]),
            $this->streamUrl($project, route('rundown.stream', ['token' => $token])),
        );
    }

    public function snapshot(string $token, MagicLinkService $links, RundownPresenter $presenter): JsonResponse
    {
        $project = $links->findProject($token, MagicLinkService::RUNDOWN);

        abort_if($project === null, 404, 'Link rundown tidak valid atau sudah kedaluwarsa.');

        return $this->snapshotPayload($project, $presenter);
    }

    public function qrShow(
        Request $request,
        string $slug,
        MagicLinkService $links,
        RundownPresenter $presenter,
        RundownOpenTracker $opens,
    ): Response {
        $project = $links->findProjectByQrSlug($slug);

        abort_if($project === null, 404, 'QR rundown tidak valid.');

        $opens->track($project, $slug, $request);

        return $this->render(
            $project,
            'qr-'.$slug,
            $presenter,
            route('rundown.qr.snapshot', ['slug' => $slug]),
            $this->streamUrl($project, route('rundown.qr.stream', ['slug' => $slug])),
        );
    }

    public function qrSnapshot(string $slug, MagicLinkService $links, RundownPresenter $presenter): JsonResponse
    {
        $project = $links->findProjectByQrSlug($slug);

        abort_if($project === null, 404, 'QR rundown tidak valid.');

        return $this->snapshotPayload($project, $presenter);
    }

    private function streamUrl(EventProject $project, string $sseUrl): ?string
    {
        return match (config('realtime.driver')) {
            'rust' => app(RealtimeTokenService::class)->streamUrl($project),
            'sse' => $sseUrl,
            default => null,
        };
    }

    private function render(EventProject $project, string $token, RundownPresenter $presenter, string $snapshotUrl, ?string $streamUrl = null): Response
    {
        return Inertia::render('rundown/show', [
            'token' => $token,
            'snapshot_url' => $snapshotUrl,
            'stream_url' => $streamUrl,
            'organization' => $project->organization !== null
                ? app(OrganizationBranding::class)->for($project->organization)
                : null,
            'project' => [
                'title' => $project->title,
                'event_date' => $project->event_date?->toDateString(),
                'venue' => $project->venue,
                'status' => $project->status->value,
                'status_label' => $project->status->label(),
                'timezone' => $project->timezone,
            ],
            'items' => $presenter->items($project, false),
            'broadcast' => $presenter->activeBroadcast($project),
        ]);
    }

    private function snapshotPayload(EventProject $project, RundownPresenter $presenter): JsonResponse
    {
        return response()->json([
            'version' => $project->version,
            'items' => $presenter->items($project, false),
            'broadcast' => $presenter->activeBroadcast($project),
        ]);
    }
}
