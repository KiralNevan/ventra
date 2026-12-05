<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

final class RundownCopyController extends Controller
{
    public function store(Request $request, EventProject $project): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'source_project_id' => ['required', 'uuid'],
        ]);

        $source = EventProject::query()->findOrFail($data['source_project_id']);

        abort_if($source->is($project), 422, 'Tidak bisa menyalin dari proyek yang sama.');

        $sourceItems = $source->rundownItems()->get();

        if ($sourceItems->isEmpty()) {
            return back()->with('error', 'Proyek sumber belum memiliki rundown.');
        }

        $dayOffset = (int) $source->event_date->diffInDays($project->event_date, false);

        DB::transaction(function () use ($project, $sourceItems, $dayOffset): void {
            $project->rundownItems()->delete();

            foreach ($sourceItems as $item) {
                $project->rundownItems()->create([
                    'order_index' => $item->order_index,
                    'session_name' => $item->session_name,
                    'scheduled_start' => $item->scheduled_start->copy()->addDays($dayOffset),
                    'scheduled_end' => $item->scheduled_end->copy()->addDays($dayOffset),
                    'target_roles' => $item->target_roles,
                    'fixed_anchor' => $item->fixed_anchor,
                    'notes' => $item->notes,
                    'item_status' => 'PENDING',
                ]);
            }

            $project->increment('version');
        });

        return back()->with('success', 'Rundown berhasil disalin dari acara sebelumnya.');
    }
}
