<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rundown_items', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->unsignedInteger('order_index');
            $table->string('session_name', 200);
            $table->timestamp('scheduled_start');
            $table->timestamp('scheduled_end');
            $table->json('target_roles')->nullable();
            $table->boolean('fixed_anchor')->default(false);
            $table->text('notes')->nullable();
            $table->string('item_status', 20)->default('PENDING');
            $table->timestamps();

            $table->index(['project_id', 'order_index']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rundown_items');
    }
};
