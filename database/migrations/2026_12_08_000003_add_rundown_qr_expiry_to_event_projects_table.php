<?php

declare(strict_types=1);

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->timestamp('rundown_qr_expires_at')->nullable()->after('rundown_qr_slug');
        });

        // QR lama tetap berlaku sampai H+7 acara; setelah itu harus dirotasi.
        DB::table('event_projects')
            ->select('id', 'event_date')
            ->whereNotNull('rundown_qr_slug')
            ->orderBy('id')
            ->chunk(100, function ($projects): void {
                foreach ($projects as $project) {
                    DB::table('event_projects')
                        ->where('id', $project->id)
                        ->update([
                            'rundown_qr_expires_at' => Carbon::parse($project->event_date)->addDays(7)->endOfDay(),
                        ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->dropColumn('rundown_qr_expires_at');
        });
    }
};
