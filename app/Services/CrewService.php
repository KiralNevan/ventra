<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CrewAssignment;
use App\Models\CrewMember;
use App\Models\EventProject;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class CrewService
{
    /**
     * @return array{assignment: CrewAssignment, token: string}
     */
    public function assign(
        EventProject $project,
        CrewMember $crewMember,
        int $agreedFee,
        int $transportAllowance,
    ): array {
        if ($crewMember->organization_id !== $project->organization_id) {
            throw ValidationException::withMessages([
                'crew_member_id' => 'Kru bukan milik organisasi ini.',
            ]);
        }

        $conflict = CrewAssignment::query()
            ->where('crew_member_id', $crewMember->id)
            ->where('project_id', '!=', $project->id)
            ->whereHas('project', function ($query) use ($project): void {
                $query->whereDate('event_date', $project->event_date->toDateString())
                    ->whereIn('status', ['DRAFT', 'ACTIVE']);
            })
            ->exists();

        if ($conflict) {
            throw ValidationException::withMessages([
                'crew_member_id' => 'Kru ini sudah ditugaskan di acara lain pada tanggal yang sama.',
            ]);
        }

        $token = Str::random(64);
        $checkinExpiresAt = $project->event_date->copy()->addDay();

        if ($checkinExpiresAt->isPast()) {
            $checkinExpiresAt = now()->addDay();
        }

        $assignment = $project->crewAssignments()->create([
            'crew_member_id' => $crewMember->id,
            'agreed_fee' => max(0, $agreedFee),
            'transport_allowance' => max(0, $transportAllowance),
            'checkin_token_hash' => hash('sha256', $token),
            'checkin_expires_at' => $checkinExpiresAt,
        ]);

        return ['assignment' => $assignment, 'token' => $token];
    }

    public function findByToken(string $token): ?CrewAssignment
    {
        return CrewAssignment::query()
            ->with(['project', 'crewMember'])
            ->where('checkin_token_hash', hash('sha256', $token))
            ->where(function ($query): void {
                $query->whereNull('checkin_expires_at')
                    ->orWhere('checkin_expires_at', '>', now());
            })
            ->first();
    }

    public function checkIn(CrewAssignment $assignment, ?float $lat = null, ?float $lng = null): CrewAssignment
    {
        if ($assignment->checked_in_at !== null) {
            return $assignment;
        }

        $assignment->forceFill([
            'checked_in_at' => now(),
            'checkin_lat' => $lat,
            'checkin_lng' => $lng,
        ])->save();

        return $assignment->refresh();
    }
}
