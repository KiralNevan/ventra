<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\InvitationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class InvitationController extends Controller
{
    public function show(string $token, InvitationService $invitations): Response
    {
        $invitation = $invitations->findPending($token);

        abort_if($invitation === null, 404, 'Undangan tidak valid atau sudah kedaluwarsa.');

        return Inertia::render('invitations/accept', [
            'token' => $token,
            'invitation' => [
                'organization_name' => $invitation->organization->name,
                'email' => $invitation->email,
                'role' => $invitation->role->value,
                'role_label' => $invitation->role->label(),
                'expires_at' => $invitation->expires_at?->toIso8601String(),
            ],
            'currentUser' => $request->user()?->only(['name', 'email']),
        ]);
    }

    public function accept(Request $request, string $token, InvitationService $invitations): RedirectResponse
    {
        $organization = $invitations->accept($token, $request->user());

        return to_route('dashboard')
            ->with('success', "Bergabung dengan {$organization->name}.");
    }
}
