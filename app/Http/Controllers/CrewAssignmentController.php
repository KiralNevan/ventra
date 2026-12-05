<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\CrewAssignment;
use App\Models\CrewMember;
use App\Models\EventProject;
use App\Services\CrewService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class CrewAssignmentController extends Controller
{
    public function store(
        Request $request,
        EventProject $project,
        CrewService $crew,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'crew_member_id' => ['required', 'uuid'],
            'agreed_fee' => ['nullable', 'integer', 'min:0'],
            'transport_allowance' => ['nullable', 'integer', 'min:0'],
        ]);

        $member = CrewMember::query()->findOrFail($data['crew_member_id']);
        $result = $crew->assign(
            $project,
            $member,
            (int) ($data['agreed_fee'] ?? $member->default_fee),
            (int) ($data['transport_allowance'] ?? 0),
        );

        return back()
            ->with('success', 'Kru ditugaskan.')
            ->with('checkin_url', route('checkin.show', ['token' => $result['token']]));
    }

    public function destroy(EventProject $project, CrewAssignment $assignment): RedirectResponse
    {
        Gate::authorize('update', $project);

        abort_unless($assignment->project_id === $project->id, 404);

        $assignment->delete();

        return back()->with('success', 'Penugasan kru dihapus.');
    }
}
