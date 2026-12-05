<?php

declare(strict_types=1);

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CrewMember extends Model
{
    use BelongsToOrganization;
    use HasUuids;

    protected $fillable = [
        'organization_id',
        'full_name',
        'phone',
        'skill_role',
        'default_fee',
    ];

    protected function casts(): array
    {
        return [
            'default_fee' => 'integer',
        ];
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(CrewAssignment::class);
    }
}
