<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('crew_members', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('organization_id')->index();
            $table->string('full_name', 150);
            $table->string('phone', 30);
            $table->string('skill_role', 80);
            $table->unsignedBigInteger('default_fee')->default(0);
            $table->timestamps();
        });

        Schema::create('crew_assignments', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->foreignUuid('crew_member_id')->constrained('crew_members')->cascadeOnDelete();
            $table->unsignedBigInteger('agreed_fee')->default(0);
            $table->unsignedBigInteger('transport_allowance')->default(0);
            $table->string('checkin_token_hash', 64)->unique();
            $table->timestamp('checked_in_at')->nullable();
            $table->double('checkin_lat')->nullable();
            $table->double('checkin_lng')->nullable();
            $table->timestamps();

            $table->unique(['project_id', 'crew_member_id']);
        });

        Schema::create('expense_items', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->string('category', 80);
            $table->string('vendor_name', 150)->nullable();
            $table->unsignedBigInteger('amount');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_items');
        Schema::dropIfExists('crew_assignments');
        Schema::dropIfExists('crew_members');
    }
};
