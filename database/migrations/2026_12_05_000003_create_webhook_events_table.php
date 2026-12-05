<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webhook_events', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('gateway', 20);
            $table->string('event_id', 120);
            $table->string('event_type', 50)->nullable();
            $table->string('status', 20)->default('RECEIVED')->index();
            $table->boolean('signature_valid')->default(false);
            $table->jsonb('payload');
            $table->text('error_message')->nullable();
            $table->timestampTz('processed_at')->nullable();
            $table->timestampsTz();

            // Kunci idempotensi utama: event yang sama tidak diproses dua kali.
            $table->unique(['gateway', 'event_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_events');
    }
};
