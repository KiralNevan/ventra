<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PaymentTermStatus;
use App\Payments\Concerns\HasPayments;
use App\Payments\Contracts\Payable;
use App\Payments\Models\PaymentTransaction;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentTerm extends Model implements Payable
{
    use HasPayments;
    use HasUuids;

    protected $fillable = [
        'project_id',
        'label',
        'amount',
        'due_date',
        'payment_status',
        'proof_file_id',
        'paid_at',
        'gateway_ref_id',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'due_date' => 'date',
            'payment_status' => PaymentTermStatus::class,
            'paid_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(EventProject::class, 'project_id')->withoutGlobalScope('organization');
    }

    public function proofFile(): BelongsTo
    {
        return $this->belongsTo(File::class, 'proof_file_id');
    }

    public function paymentOrganizationId(): string
    {
        return (string) $this->project?->organization_id;
    }

    public function paymentAmount(): int
    {
        return (int) $this->amount;
    }

    public function paymentDescription(): string
    {
        return "Termin {$this->label} - {$this->project?->title}";
    }

    public function paymentCustomer(): array
    {
        return array_filter([
            'first_name' => $this->project?->client_name,
            'phone' => $this->project?->client_phone,
        ]);
    }

    public function paymentIsPayable(): bool
    {
        return in_array($this->payment_status, [PaymentTermStatus::UNPAID, PaymentTermStatus::EXPIRED], true);
    }

    public function markPaid(PaymentTransaction $transaction): void
    {
        $this->forceFill([
            'payment_status' => PaymentTermStatus::PAID,
            'paid_at' => $transaction->paid_at ?? now(),
            'gateway_ref_id' => $transaction->gateway_reference,
        ])->save();
    }
}
