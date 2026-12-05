<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('event_projects', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

            $table->string('title', 200);
            $table->string('client_name', 150);
            $table->string('client_phone', 30);
            $table->date('event_date');
            $table->string('venue', 255)->nullable();
            $table->unsignedBigInteger('contract_value')->default(0);
            $table->string('status', 20)->default('DRAFT');
            $table->string('timezone', 50)->default('Asia/Jakarta');
            $table->unsignedInteger('version')->default(0);
            $table->text('description')->nullable();

            $table->string('client_token_hash', 64)->nullable()->unique();
            $table->string('rundown_token_hash', 64)->nullable()->unique();
            $table->timestamp('token_expires_at')->nullable();
            $table->string('portal_pin_hash')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['organization_id', 'event_date']);
            $table->index(['organization_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_projects');
    }
};
