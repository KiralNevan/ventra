<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RundownItem extends Model
{
    use HasUuids;

    protected $fillable = [
        'project_id',
        'order_index',
        'session_name',
        'scheduled_start',
        'scheduled_end',
        'target_roles',
        'fixed_anchor',
        'notes',
        'item_status',
    ];

    protected function casts(): array
    {
        return [
            'order_index' => 'integer',
            'scheduled_start' => 'datetime',
            'scheduled_end' => 'datetime',
            'target_roles' => 'array',
            'fixed_anchor' => 'boolean',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }
}
