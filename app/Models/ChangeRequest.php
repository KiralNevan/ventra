<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ChangeRequestRequester;
use App\Enums\ChangeRequestStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChangeRequest extends Model
{
    use HasUuids;

    protected $fillable = [
        'project_id',
        'brief_id',
        'requested_by',
        'description',
        'extra_fee',
        'status',
        'client_approved_at',
        'eo_approved_at',
        'payment_term_id',
        'applied_at',
    ];

    protected function casts(): array
    {
        return [
            'requested_by' => ChangeRequestRequester::class,
            'extra_fee' => 'integer',
            'status' => ChangeRequestStatus::class,
            'client_approved_at' => 'datetime',
            'eo_approved_at' => 'datetime',
            'applied_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }

    public function brief(): BelongsTo
    {
        return $this->belongsTo(BriefDocument::class, 'brief_id');
    }

    public function paymentTerm(): BelongsTo
    {
        return $this->belongsTo(PaymentTerm::class, 'payment_term_id');
    }

    public function hasBothApprovals(): bool
    {
        return $this->client_approved_at !== null && $this->eo_approved_at !== null;
    }
}
