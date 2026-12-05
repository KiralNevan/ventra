<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('crew_assignments', function (Blueprint $table): void {
            $table->timestamp('checkin_expires_at')->nullable()->after('checkin_token_hash');
        });
    }

    public function down(): void
    {
        Schema::table('crew_assignments', function (Blueprint $table): void {
            $table->dropColumn('checkin_expires_at');
        });
    }
};
