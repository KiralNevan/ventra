<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\BriefStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BriefDocument extends Model
{
    use HasUuids;

    protected $fillable = [
        'project_id',
        'content',
        'status',
        'version',
        'locked_at',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'status' => BriefStatus::class,
            'version' => 'integer',
            'locked_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }

    public function versions(): HasMany
    {
        return $this->hasMany(BriefVersion::class, 'brief_id')->orderByDesc('version');
    }

    public function changeRequests(): HasMany
    {
        return $this->hasMany(ChangeRequest::class, 'brief_id');
    }

    public function isLocked(): bool
    {
        return $this->status === BriefStatus::LOCKED;
    }
}
