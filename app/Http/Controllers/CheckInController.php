<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\CrewService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class CheckInController extends Controller
{
    public function show(string $token, CrewService $crew): Response
    {
        $assignment = $crew->findByToken($token);

        abort_if($assignment === null, 404, 'Link check-in tidak valid.');

        return Inertia::render('checkin/show', [
            'token' => $token,
            'assignment' => [
                'crew_name' => $assignment->crewMember?->full_name,
                'crew_role' => $assignment->crewMember?->skill_role,
                'checked_in_at' => $assignment->checked_in_at?->toIso8601String(),
                'project' => [
                    'title' => $assignment->project?->title,
                    'event_date' => $assignment->project?->event_date?->toDateString(),
                    'venue' => $assignment->project?->venue,
                ],
            ],
        ]);
    }

    public function store(Request $request, string $token, CrewService $crew): RedirectResponse
    {
        $assignment = $crew->findByToken($token);

        abort_if($assignment === null, 404, 'Link check-in tidak valid.');

        $data = $request->validate([
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $crew->checkIn(
            $assignment,
            isset($data['lat']) ? (float) $data['lat'] : null,
            isset($data['lng']) ? (float) $data['lng'] : null,
        );

        return back()->with('success', 'Check-in berhasil.');
    }
}
