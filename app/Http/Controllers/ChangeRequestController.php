<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ChangeRequestRequester;
use App\Models\ChangeRequest;
use App\Models\EventProject;
use App\Services\BriefService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class ChangeRequestController extends Controller
{
    public function store(
        Request $request,
        EventProject $project,
        BriefService $briefs,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'description' => ['required', 'string', 'max:5000'],
            'extra_fee' => ['nullable', 'integer', 'min:0'],
        ]);

        $briefs->createChangeRequest(
            $project,
            ChangeRequestRequester::EO,
            $data['description'],
            (int) ($data['extra_fee'] ?? 0),
            $request->user()->id,
        );

        return back()->with('success', 'Change request diajukan ke klien.');
    }

    public function updateFee(
        Request $request,
        EventProject $project,
        ChangeRequest $changeRequest,
        BriefService $briefs,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        abort_unless($changeRequest->project_id === $project->id, 404);

        $data = $request->validate([
            'extra_fee' => ['required', 'integer', 'min:0'],
        ]);

        $briefs->setFee($changeRequest, (int) $data['extra_fee']);

        return back()->with('success', 'Biaya change request diperbarui.');
    }

    public function approve(
        EventProject $project,
        ChangeRequest $changeRequest,
        BriefService $briefs,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        abort_unless($changeRequest->project_id === $project->id, 404);

        $briefs->approve($changeRequest, ChangeRequestRequester::EO);

        return back()->with('success', 'Change request disetujui.');
    }

    public function reject(
        EventProject $project,
        ChangeRequest $changeRequest,
        BriefService $briefs,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        abort_unless($changeRequest->project_id === $project->id, 404);

        $briefs->reject($changeRequest);

        return back()->with('success', 'Change request ditolak.');
    }
}
