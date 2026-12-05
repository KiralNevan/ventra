<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_transactions', function (Blueprint $table): void {
            $table->uuid('id')->primary();

            // Tenant pemilik transaksi. Untuk pembayaran klien ke EO, ini
            // adalah organization_id milik EO.
            $table->uuid('organization_id')->index();

            // Bisa BillingInvoice (Ventra ke EO) atau PaymentTerm (klien ke EO).
            $table->uuidMorphs('payable');

            $table->string('gateway', 20)->index(); // midtrans, manual, xendit
            $table->string('external_id', 60);
            $table->string('method', 30)->nullable(); // qris, va, ewallet, manual_transfer
            $table->unsignedBigInteger('amount');
            $table->string('status', 20)->default('PENDING')->index();
            $table->string('gateway_reference', 120)->nullable();
            $table->text('payment_url')->nullable();
            $table->text('qr_string')->nullable();
            $table->timestampTz('expires_at')->nullable();
            $table->timestampTz('paid_at')->nullable();
            $table->jsonb('raw_response')->nullable();
            $table->timestampsTz();

            $table->unique(['gateway', 'external_id']);
            $table->index(['status', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_transactions');
    }
};
