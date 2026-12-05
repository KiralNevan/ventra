<?php

declare(strict_types=1);

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WhatsAppMessage extends Model
{
    use BelongsToOrganization;
    use HasUuids;

    protected $table = 'whatsapp_messages';

    public const STATUS_PENDING = 'PENDING';

    public const STATUS_SENT = 'SENT';

    public const STATUS_FAILED = 'FAILED';

    protected $fillable = [
        'organization_id',
        'project_id',
        'user_id',
        'recipient_name',
        'recipient_phone',
        'template_key',
        'message',
        'status',
        'gateway',
        'external_id',
        'attempts',
        'last_error',
        'idempotency_key',
        'scheduled_at',
        'sent_at',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'attempts' => 'integer',
            'scheduled_at' => 'datetime',
            'sent_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
