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
            $table->timestamp('whatsapp_consent_at')->nullable()->after('contract_accepted_ip');
            $table->string('whatsapp_consent_ip', 45)->nullable()->after('whatsapp_consent_at');
        });
    }

    public function down(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->dropColumn(['whatsapp_consent_at', 'whatsapp_consent_ip']);
        });
    }
};
