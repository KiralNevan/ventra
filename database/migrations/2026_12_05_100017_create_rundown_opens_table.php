<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rundown_opens', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('organization_id')->index();
            $table->uuid('project_id')->index();
            $table->string('token_hash', 64)->index();
            $table->string('ip_hash', 64)->index();
            $table->string('user_agent', 255)->nullable();
            $table->timestamp('opened_at')->index();
            $table->json('meta')->nullable();
            $table->timestamps();

            $table->index(['organization_id', 'opened_at']);
            $table->index(['project_id', 'opened_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rundown_opens');
    }
};
