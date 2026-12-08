<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Models\Invitation;
use App\Services\CurrentOrganization;
use App\Services\InvitationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class OrganizationMemberController extends Controller
{
    public function index(Request $request): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeManage($request, $organization);

        $members = $organization->memberships()
            ->with('user')
            ->paginate(50)
            ->withQueryString()
            ->through(fn ($membership): array => [
                'id' => $membership->id,
                'name' => $membership->user?->name,
                'email' => $membership->user?->email,
                'role' => $membership->role->value,
                'role_label' => $membership->role->label(),
                'joined_at' => $membership->created_at?->toIso8601String(),
            ]);

        $invitations = $organization->invitations()
            ->whereNull('accepted_at')
            ->where('expires_at', '>', now())
            ->latest()
            ->get()
            ->map(fn (Invitation $invitation): array => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'role' => $invitation->role->value,
                'role_label' => $invitation->role->label(),
                'expires_at' => $invitation->expires_at?->toIso8601String(),
            ])
            ->all();

        return Inertia::render('members/index', [
            'organization' => $organization->only(['id', 'name', 'slug']),
            'members' => $members,
            'invitations' => $invitations,
            'roles' => collect(MembershipRole::cases())->map(fn (MembershipRole $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
            ])->all(),
        ]);
    }

    public function store(Request $request, InvitationService $invitations): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeManage($request, $organization);

        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', 'in:owner,admin,show_director'],
        ]);

        if ($data['role'] === MembershipRole::OWNER->value
            && ! $request->user()->hasRoleIn($organization, MembershipRole::OWNER)) {
            abort(403, 'Hanya owner yang bisa mengundang owner lain.');
        }

        $result = $invitations->invite(
            $organization,
            $data['email'],
            MembershipRole::from($data['role']),
            $request->user()->id,
        );

        return back()
            ->with('success', 'Undangan dibuat. Kirim link ini ke email tersebut.')
            ->with('invite_url', route('invitations.show', ['token' => $result['token']]));
    }

    public function destroy(Request $request, Invitation $invitation): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        $this->authorizeManage($request, $organization);

        abort_unless($invitation->organization_id === $organization->id, 404);

        $invitation->delete();

        return back()->with('success', 'Undangan dibatalkan.');
    }

    private function authorizeManage(Request $request, $organization): void
    {
        abort_unless(
            $request->user()?->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN),
            403,
        );
    }
}
