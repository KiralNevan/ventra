<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ProjectStatus;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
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
        'rundown_qr_slug',
        'rundown_qr_expires_at',
        'token_expires_at',
        'portal_pin_hash',
        'contract_accepted_at',
        'contract_accepted_ip',
        'whatsapp_consent_at',
        'whatsapp_consent_ip',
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
            'rundown_qr_expires_at' => 'datetime',
            'token_expires_at' => 'datetime',
            'contract_accepted_at' => 'datetime',
            'whatsapp_consent_at' => 'datetime',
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

    public function magicLinks(): HasMany
    {
        return $this->hasMany(MagicLink::class, 'project_id');
    }

    public function rundownItems(): HasMany
    {
        return $this->hasMany(RundownItem::class, 'project_id')->orderBy('order_index');
    }

    public function paymentTerms(): HasMany
    {
        return $this->hasMany(PaymentTerm::class, 'project_id')->orderBy('due_date');
    }

    public function brief(): HasOne
    {
        return $this->hasOne(BriefDocument::class, 'project_id');
    }

    public function changeRequests(): HasMany
    {
        return $this->hasMany(ChangeRequest::class, 'project_id')->latest();
    }

    public function broadcasts(): HasMany
    {
        return $this->hasMany(RundownBroadcast::class, 'project_id')->latest();
    }

    public function crewAssignments(): HasMany
    {
        return $this->hasMany(CrewAssignment::class, 'project_id');
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(ExpenseItem::class, 'project_id');
    }

    public function hasPortalPin(): bool
    {
        return filled($this->portal_pin_hash);
    }
}
