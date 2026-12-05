<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\RundownItem;
use App\Services\RealtimePublisher;
use App\Services\RundownPresenter;
use App\Services\RundownShiftService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

final class RundownController extends Controller
{
    public function control(EventProject $project, RundownPresenter $presenter): Response
    {
        Gate::authorize('operateRundown', $project);

        return Inertia::render('rundown/control', [
            'project' => [
                'id' => $project->id,
                'title' => $project->title,
                'event_date' => $project->event_date?->toDateString(),
                'venue' => $project->venue,
                'version' => $project->version,
            ],
            'items' => $presenter->items($project),
            'broadcast' => $presenter->activeBroadcast($project),
        ]);
    }

    public function shift(
        Request $request,
        EventProject $project,
        RundownShiftService $shift,
    ): RedirectResponse {
        Gate::authorize('operateRundown', $project);

        $data = $request->validate([
            'from_item_id' => ['required', 'uuid'],
            'shift_minutes' => ['required', 'integer', 'between:-180,180'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $shift->shift(
            $project,
            $data['from_item_id'],
            (int) $data['shift_minutes'],
            $request->user()->id,
            $data['reason'] ?? null,
        );

        return back()->with('success', "Jadwal digeser {$data['shift_minutes']} menit.");
    }

    public function broadcast(
        Request $request,
        EventProject $project,
        RundownShiftService $shift,
    ): RedirectResponse {
        Gate::authorize('operateRundown', $project);

        $data = $request->validate([
            'message' => ['required', 'string', 'max:200'],
            'severity' => ['required', 'in:info,warning,danger'],
        ]);

        $shift->broadcast($project, $data['message'], $data['severity'], $request->user()->id);

        return back()->with('success', 'Broadcast dikirim.');
    }

    public function status(
        Request $request,
        EventProject $project,
        RundownItem $item,
        RealtimePublisher $realtime,
    ): RedirectResponse {
        Gate::authorize('operateRundown', $project);

        abort_unless($item->project_id === $project->id, 404);

        $data = $request->validate([
            'item_status' => ['required', 'in:PENDING,IN_PROGRESS,DONE'],
        ]);

        $item->forceFill(['item_status' => $data['item_status']])->save();
        $project->increment('version');
        $realtime->publish($project->fresh());

        return back()->with('success', 'Status sesi diperbarui.');
    }
}
