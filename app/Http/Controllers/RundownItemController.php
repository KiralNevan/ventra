<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\RundownItem;
use App\Services\RealtimePublisher;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

final class RundownItemController extends Controller
{
    public function store(Request $request, EventProject $project, RealtimePublisher $realtime): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $this->validated($request);
        [$start, $end] = $this->timestamps($project, $data['start'], $data['end']);

        DB::transaction(function () use ($project, $data, $start, $end): void {
            EventProject::query()->whereKey($project->id)->lockForUpdate()->firstOrFail();

            $nextOrder = (int) $project->rundownItems()->max('order_index') + 1;

            $project->rundownItems()->create([
                'order_index' => $nextOrder,
                'session_name' => $data['session_name'],
                'scheduled_start' => $start,
                'scheduled_end' => $end,
                'target_roles' => $this->roles($data['target_roles'] ?? null),
                'fixed_anchor' => (bool) ($data['fixed_anchor'] ?? false),
                'notes' => $data['notes'] ?? null,
                'item_status' => $data['item_status'] ?? 'PENDING',
            ]);

            $project->increment('version');
        });

        $realtime->publish($project->fresh());

        return back()->with('success', 'Sesi rundown ditambahkan.');
    }

    public function update(
        Request $request,
        EventProject $project,
        RundownItem $item,
        RealtimePublisher $realtime,
    ): RedirectResponse {
        Gate::authorize('update', $project);
        abort_unless($item->project_id === $project->id, 404);

        $data = $this->validated($request);
        [$start, $end] = $this->timestamps($project, $data['start'], $data['end']);

        $item->forceFill([
            'session_name' => $data['session_name'],
            'scheduled_start' => $start,
            'scheduled_end' => $end,
            'target_roles' => $this->roles($data['target_roles'] ?? null),
            'fixed_anchor' => (bool) ($data['fixed_anchor'] ?? false),
            'notes' => $data['notes'] ?? null,
            'item_status' => $data['item_status'] ?? $item->item_status,
        ])->save();

        $project->increment('version');
        $realtime->publish($project->fresh());

        return back()->with('success', 'Sesi rundown diperbarui.');
    }

    public function destroy(EventProject $project, RundownItem $item, RealtimePublisher $realtime): RedirectResponse
    {
        Gate::authorize('update', $project);
        abort_unless($item->project_id === $project->id, 404);

        DB::transaction(function () use ($project, $item): void {
            EventProject::query()->whereKey($project->id)->lockForUpdate()->firstOrFail();

            $item->delete();

            foreach ($project->rundownItems()->orderBy('order_index')->get() as $index => $remaining) {
                $remaining->forceFill(['order_index' => $index + 1])->save();
            }

            $project->increment('version');
        });

        $realtime->publish($project->fresh());

        return back()->with('success', 'Sesi rundown dihapus.');
    }

    public function reorder(Request $request, EventProject $project, RealtimePublisher $realtime): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string', 'max:64'],
        ]);

        $items = $project->rundownItems()->whereIn('id', $data['ids'])->get()->keyBy('id');

        abort_if($items->count() !== count($data['ids']), 422, 'Ada sesi yang bukan milik proyek ini.');

        DB::transaction(function () use ($project, $data, $items): void {
            EventProject::query()->whereKey($project->id)->lockForUpdate()->firstOrFail();

            foreach ($data['ids'] as $index => $id) {
                $items[$id]->forceFill(['order_index' => $index + 1])->save();
            }

            $project->increment('version');
        });

        $realtime->publish($project->fresh());

        return back()->with('success', 'Urutan rundown diperbarui.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'session_name' => ['required', 'string', 'max:200'],
            'start' => ['required', 'date_format:H:i'],
            'end' => ['required', 'date_format:H:i'],
            'target_roles' => ['nullable', 'string', 'max:255'],
            'fixed_anchor' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'item_status' => ['sometimes', Rule::in(['PENDING', 'IN_PROGRESS', 'DONE'])],
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function timestamps(EventProject $project, string $start, string $end): array
    {
        $date = $project->event_date->toDateString();
        $startAt = Carbon::parse($date.' '.$start, $project->timezone);
        $endAt = Carbon::parse($date.' '.$end, $project->timezone);

        if ($endAt->lessThanOrEqualTo($startAt)) {
            $endAt->addDay();
        }

        return [$startAt, $endAt];
    }

    /**
     * @return array<int, string>
     */
    private function roles(?string $roles): array
    {
        if (blank($roles)) {
            return ['ALL'];
        }

        $parsed = collect(explode(',', $roles))
            ->map(fn (string $role): string => trim($role))
            ->filter()
            ->values()
            ->all();

        return $parsed === [] ? ['ALL'] : $parsed;
    }
}
