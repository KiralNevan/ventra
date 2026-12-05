<?php

declare(strict_types=1);

namespace App\Payments\Models;

use App\Payments\Concerns\HasPayments;
use App\Payments\Contracts\Payable;
use App\Payments\Enums\BillingInvoiceStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class BillingInvoice extends Model implements Payable
{
    use HasPayments;
    use HasUuids;

    public const TYPE_PRO_MONTHLY = 'PRO_MONTHLY';

    public const TYPE_PRO_ANNUAL = 'PRO_ANNUAL';

    public const TYPE_PAY_PER_EVENT = 'PAY_PER_EVENT';

    protected $attributes = [
        'status' => 'OPEN',
    ];

    protected $fillable = [
        'organization_id',
        'project_id',
        'number',
        'type',
        'amount',
        'status',
        'due_date',
        'period_start',
        'period_end',
        'paid_at',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'status' => BillingInvoiceStatus::class,
            'due_date' => 'date',
            'period_start' => 'immutable_datetime',
            'period_end' => 'immutable_datetime',
            'paid_at' => 'immutable_datetime',
            'meta' => 'array',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $invoice): void {
            if (blank($invoice->number)) {
                $invoice->number = 'INV-'.now()->format('Ym').'-'.Str::upper((string) Str::ulid());
            }
        });
    }

    public function isPaid(): bool
    {
        return $this->status === BillingInvoiceStatus::PAID;
    }

    public function paymentOrganizationId(): string
    {
        return (string) $this->organization_id;
    }

    public function paymentAmount(): int
    {
        return (int) $this->amount;
    }

    public function paymentDescription(): string
    {
        $label = match ($this->type) {
            self::TYPE_PRO_MONTHLY => 'Ventra Pro Bulanan',
            self::TYPE_PRO_ANNUAL => 'Ventra Pro Tahunan',
            self::TYPE_PAY_PER_EVENT => 'Ventra Pay-Per-Event',
            default => 'Ventra Invoice',
        };

        return $label.' '.$this->number;
    }

    public function paymentCustomer(): array
    {
        $meta = $this->meta ?? [];
        $customer = is_array($meta['customer'] ?? null) ? $meta['customer'] : [];

        return array_filter([
            'first_name' => $customer['first_name'] ?? $meta['organization_name'] ?? 'Ventra',
            'email' => $customer['email'] ?? null,
            'phone' => $customer['phone'] ?? null,
        ], static fn (mixed $value): bool => $value !== null && $value !== '');
    }

    public function paymentIsPayable(): bool
    {
        return $this->status === BillingInvoiceStatus::OPEN && $this->amount > 0;
    }

    public function markPaid(PaymentTransaction $transaction): void
    {
        if ($this->isPaid()) {
            return;
        }

        $this->forceFill([
            'status' => BillingInvoiceStatus::PAID,
            'paid_at' => $transaction->paid_at ?? now(),
        ])->save();
    }
}
