<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\MembershipRole;
use App\Models\Invitation;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class InvitationService
{
    /**
     * @return array{invitation: Invitation, token: string}
     */
    public function invite(
        Organization $organization,
        string $email,
        MembershipRole $role,
        int $invitedBy,
    ): array {
        $email = strtolower(trim($email));

        $alreadyMember = $organization->memberships()
            ->whereHas('user', fn ($query) => $query->where('email', $email))
            ->exists();

        if ($alreadyMember) {
            throw ValidationException::withMessages([
                'email' => 'Email ini sudah menjadi anggota organisasi.',
            ]);
        }

        $token = Str::random(64);

        $invitation = Invitation::create([
            'organization_id' => $organization->id,
            'email' => $email,
            'role' => $role,
            'token_hash' => hash('sha256', $token),
            'invited_by' => $invitedBy,
            'expires_at' => now()->addDays(7),
        ]);

        return ['invitation' => $invitation, 'token' => $token];
    }

    public function findPending(string $token): ?Invitation
    {
        return Invitation::query()
            ->with('organization')
            ->where('token_hash', hash('sha256', $token))
            ->whereNull('accepted_at')
            ->where('expires_at', '>', now())
            ->first();
    }

    public function accept(string $token, User $user): Organization
    {
        $invitation = $this->findPending($token);

        if ($invitation === null) {
            throw ValidationException::withMessages([
                'invitation' => 'Undangan tidak valid atau sudah kedaluwarsa.',
            ]);
        }

        if (strcasecmp($invitation->email, $user->email) !== 0) {
            throw ValidationException::withMessages([
                'invitation' => 'Undangan ini ditujukan untuk email lain.',
            ]);
        }

        return DB::transaction(function () use ($invitation, $user): Organization {
            $organization = $invitation->organization;

            $organization->memberships()->firstOrCreate(
                ['user_id' => $user->id],
                ['role' => $invitation->role],
            );

            $user->forceFill([
                'current_organization_id' => $organization->id,
            ])->save();

            $invitation->forceFill(['accepted_at' => now()])->save();

            return $organization;
        });
    }
}
