<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->string('rundown_qr_slug', 64)->nullable()->unique()->after('rundown_token_hash');
        });
    }

    public function down(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->dropColumn('rundown_qr_slug');
        });
    }
};
