<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\BriefService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class BriefController extends Controller
{
    public function update(
        Request $request,
        EventProject $project,
        BriefService $briefs,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'content' => ['required', 'string', 'max:20000'],
        ]);

        $briefs->update($project, $data['content'], $request->user()->id);

        return back()->with('success', 'Brief disimpan.');
    }

    public function lock(EventProject $project, BriefService $briefs): RedirectResponse
    {
        Gate::authorize('update', $project);

        $briefs->lock($project, request()->user()->id);

        return back()->with('success', 'Brief dikunci. Perubahan berikutnya harus lewat change request.');
    }
}
