<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ProjectStatus;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EventProject extends Model
{
    use BelongsToOrganization;
    use HasUuids;
    use SoftDeletes;

    protected $fillable = [
        'organization_id',
        'created_by',
        'title',
        'client_name',
        'client_phone',
        'event_date',
        'venue',
        'contract_value',
        'status',
        'timezone',
        'version',
        'description',
        'client_token_hash',
        'rundown_token_hash',
        'token_expires_at',
        'portal_pin_hash',
    ];

    protected $hidden = [
        'client_token_hash',
        'rundown_token_hash',
        'portal_pin_hash',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date:Y-m-d',
            'contract_value' => 'integer',
            'status' => ProjectStatus::class,
            'version' => 'integer',
            'token_expires_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function files(): MorphMany
    {
        return $this->morphMany(File::class, 'attachable');
    }

    public function rundownItems(): HasMany
    {
        return $this->hasMany(RundownItem::class, 'project_id')->orderBy('order_index');
    }

    public function hasPortalPin(): bool
    {
        return filled($this->portal_pin_hash);
    }
}
