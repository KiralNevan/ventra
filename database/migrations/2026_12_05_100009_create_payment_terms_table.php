<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_terms', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->string('label', 100);
            $table->unsignedBigInteger('amount');
            $table->date('due_date');
            $table->string('payment_status', 20)->default('UNPAID')->index();
            $table->foreignUuid('proof_file_id')->nullable()->constrained('files')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->string('gateway_ref_id', 120)->nullable();
            $table->timestamps();

            $table->index(['project_id', 'payment_status']);
            $table->index(['due_date', 'payment_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_terms');
    }
};
