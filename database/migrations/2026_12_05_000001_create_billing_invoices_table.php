<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('billing_invoices', function (Blueprint $table): void {
            $table->uuid('id')->primary();

            // Sengaja tanpa foreign key agar modul bisa dipasang di template
            // yang memakai nama tabel tenant berbeda (organizations/teams).
            $table->uuid('organization_id')->index();

            // Diisi hanya untuk invoice PAY_PER_EVENT.
            $table->uuid('project_id')->nullable()->index();

            $table->string('number', 40)->unique();
            $table->string('type', 30)->index(); // PRO_MONTHLY, PRO_ANNUAL, PAY_PER_EVENT
            $table->unsignedBigInteger('amount'); // rupiah, tanpa desimal
            $table->string('status', 20)->default('OPEN')->index();
            $table->date('due_date');
            $table->timestampTz('period_start')->nullable();
            $table->timestampTz('period_end')->nullable();
            $table->timestampTz('paid_at')->nullable();
            $table->jsonb('meta')->nullable();
            $table->timestampsTz();

            $table->index(['organization_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('billing_invoices');
    }
};
