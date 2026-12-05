<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PaymentTermStatus;
use App\Models\EventProject;
use App\Models\File;
use App\Models\PaymentTerm;
use App\Payments\Enums\GatewayName;
use App\Payments\Enums\PaymentStatus;
use App\Payments\Models\PaymentTransaction;
use App\Payments\Services\PaymentService;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

final class PaymentTermService
{
    public function __construct(
        private readonly PaymentService $payments,
        private readonly ProjectFileService $files,
    ) {}

    public function create(
        EventProject $project,
        string $label,
        int $amount,
        string $dueDate,
    ): PaymentTerm {
        return $project->paymentTerms()->create([
            'label' => $label,
            'amount' => $amount,
            'due_date' => $dueDate,
            'payment_status' => PaymentTermStatus::UNPAID,
        ]);
    }

    public function attachProof(PaymentTerm $term, UploadedFile $file, ?int $userId = null): File
    {
        if ($term->payment_status === PaymentTermStatus::PAID) {
            throw ValidationException::withMessages([
                'file' => 'Termin ini sudah lunas.',
            ]);
        }

        $this->ensureManualTransaction($term);

        $fileModel = $this->files->store(
            $term->project,
            $file,
            'payment_proof',
            $userId,
        );

        $term->forceFill([
            'proof_file_id' => $fileModel->id,
            'payment_status' => PaymentTermStatus::PENDING,
        ])->save();

        return $fileModel;
    }

    public function verifyManual(PaymentTerm $term): PaymentTerm
    {
        $transaction = $term->payments()
            ->where('gateway', GatewayName::MANUAL->value)
            ->where('status', PaymentStatus::PENDING->value)
            ->latest()
            ->first();

        if ($transaction === null) {
            throw ValidationException::withMessages([
                'term' => 'Tidak ada transaksi manual yang menunggu verifikasi.',
            ]);
        }

        $this->payments->confirmManually($transaction, 'Diverifikasi admin');

        return $term->refresh();
    }

    public function checkoutManual(PaymentTerm $term): PaymentTransaction
    {
        return $this->ensureManualTransaction($term);
    }

    private function ensureManualTransaction(PaymentTerm $term): PaymentTransaction
    {
        $existing = $term->payments()
            ->where('gateway', GatewayName::MANUAL->value)
            ->where('status', PaymentStatus::PENDING->value)
            ->latest()
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        return $this->payments->createPayment($term, GatewayName::MANUAL);
    }
}
