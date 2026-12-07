<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // PostgreSQL tidak membuat index otomatis untuk kolom foreign key.
        // Kolom di bawah ini dipakai di query harian (crew conflict check,
        // profit/expense, change request payment, dan daftar organisasi user).
        Schema::table('crew_assignments', function (Blueprint $table): void {
            $table->index('crew_member_id');
        });

        Schema::table('expense_items', function (Blueprint $table): void {
            $table->index('project_id');
        });

        Schema::table('change_requests', function (Blueprint $table): void {
            $table->index('payment_term_id');
        });

        Schema::table('memberships', function (Blueprint $table): void {
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('crew_assignments', function (Blueprint $table): void {
            $table->dropIndex(['crew_member_id']);
        });

        Schema::table('expense_items', function (Blueprint $table): void {
            $table->dropIndex(['project_id']);
        });

        Schema::table('change_requests', function (Blueprint $table): void {
            $table->dropIndex(['payment_term_id']);
        });

        Schema::table('memberships', function (Blueprint $table): void {
            $table->dropIndex(['user_id']);
        });
    }
};
