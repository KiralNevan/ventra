<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\MagicLinkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

final class ClientPortalController extends Controller
{
    public function show(Request $request, string $token, MagicLinkService $links): Response
    {
        $project = $links->findProject($token, MagicLinkService::CLIENT);

        abort_if($project === null, 404, 'Link portal tidak valid atau sudah kedaluwarsa.');

        if ($project->hasPortalPin() && ! $request->session()->get($this->sessionKey($project))) {
            return Inertia::render('portal/pin', [
                'token' => $token,
                'project' => $this->publicSummary($project),
            ]);
        }

        return Inertia::render('portal/show', [
            'project' => $this->publicSummary($project),
        ]);
    }

    public function unlock(Request $request, string $token, MagicLinkService $links): RedirectResponse
    {
        $project = $links->findProject($token, MagicLinkService::CLIENT);

        abort_if($project === null, 404, 'Link portal tidak valid atau sudah kedaluwarsa.');

        if (! $project->hasPortalPin()) {
            return to_route('portal.show', ['token' => $token]);
        }

        $request->validate([
            'pin' => ['required', 'digits:4'],
        ]);

        if (! Hash::check((string) $request->input('pin'), (string) $project->portal_pin_hash)) {
            throw ValidationException::withMessages([
                'pin' => 'PIN tidak sesuai.',
            ]);
        }

        $request->session()->put($this->sessionKey($project), true);

        return to_route('portal.show', ['token' => $token]);
    }

    /**
     * @return array<string, mixed>
     */
    private function publicSummary(EventProject $project): array
    {
        return [
            'title' => $project->title,
            'client_name' => $project->client_name,
            'event_date' => $project->event_date?->toDateString(),
            'venue' => $project->venue,
            'contract_value' => $project->contract_value,
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'timezone' => $project->timezone,
        ];
    }

    private function sessionKey(EventProject $project): string
    {
        return 'portal.unlocked.'.$project->id;
    }
}
