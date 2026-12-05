<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CrewAssignment extends Model
{
    use HasUuids;

    protected $fillable = [
        'project_id',
        'crew_member_id',
        'agreed_fee',
        'transport_allowance',
        'checkin_token_hash',
        'checkin_expires_at',
        'checked_in_at',
        'checkin_lat',
        'checkin_lng',
    ];

    protected $hidden = [
        'checkin_token_hash',
    ];

    protected function casts(): array
    {
        return [
            'agreed_fee' => 'integer',
            'transport_allowance' => 'integer',
            'checkin_expires_at' => 'datetime',
            'checked_in_at' => 'datetime',
            'checkin_lat' => 'float',
            'checkin_lng' => 'float',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }

    public function crewMember(): BelongsTo
    {
        return $this->belongsTo(CrewMember::class);
    }
}
