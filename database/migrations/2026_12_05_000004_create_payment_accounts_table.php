<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_accounts', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('organization_id')->index();
            $table->string('gateway', 20);
            $table->string('external_account_id', 120);
            $table->string('status', 20)->default('PENDING')->index(); // PENDING, ACTIVE, SUSPENDED
            $table->jsonb('meta')->nullable();
            $table->timestampsTz();

            $table->unique(['organization_id', 'gateway']);
            $table->unique(['gateway', 'external_account_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_accounts');
    }
};
