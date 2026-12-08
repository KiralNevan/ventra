<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipRole;
use App\Models\CrewMember;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class CrewMemberController extends Controller
{
    public function index(Request $request): Response
    {
        $organization = app(CurrentOrganization::class)->require();
        abort_unless(
            $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN),
            403,
        );

        $members = CrewMember::query()
            ->orderBy('full_name')
            ->paginate(50)
            ->withQueryString()
            ->through(fn (CrewMember $member): array => [
                'id' => $member->id,
                'full_name' => $member->full_name,
                'phone' => $member->phone,
                'skill_role' => $member->skill_role,
                'default_fee' => $member->default_fee,
            ]);

        return Inertia::render('crew/index', [
            'organization' => $organization->only(['id', 'name']),
            'members' => $members,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        abort_unless(
            $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN),
            403,
        );

        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:30'],
            'skill_role' => ['required', 'string', 'max:80'],
            'default_fee' => ['nullable', 'integer', 'min:0'],
        ]);

        CrewMember::create([
            ...$data,
            'organization_id' => $organization->id,
            'default_fee' => $data['default_fee'] ?? 0,
        ]);

        return back()->with('success', 'Kru ditambahkan.');
    }

    public function destroy(Request $request, CrewMember $crewMember): RedirectResponse
    {
        $organization = app(CurrentOrganization::class)->require();
        abort_unless(
            $request->user()->hasRoleIn($organization, MembershipRole::OWNER, MembershipRole::ADMIN),
            403,
        );
        abort_unless($crewMember->organization_id === $organization->id, 404);

        $crewMember->delete();

        return back()->with('success', 'Kru dihapus.');
    }
}
