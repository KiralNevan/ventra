<?php

declare(strict_types=1);

namespace App\Payments\Contracts;

use App\Payments\Models\PaymentTransaction;

/**
 * Apa pun yang bisa dibayar: BillingInvoice (EO ke Ventra) atau PaymentTerm
 * (klien ke EO). Implementasi harus mengembalikan nominal dalam rupiah bulat.
 */
interface Payable
{
    public function getMorphClass();

    public function getKey();

    public function paymentOrganizationId(): string;

    public function paymentAmount(): int;

    public function paymentDescription(): string;

    /**
     * @return array{first_name?: string, email?: string, phone?: string}
     */
    public function paymentCustomer(): array;

    public function paymentIsPayable(): bool;

    public function markPaid(PaymentTransaction $transaction): void;
}
