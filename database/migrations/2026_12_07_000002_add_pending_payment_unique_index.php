<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Rapikan duplikat lama sebelum index unik dipasang: pertahankan
        // transaksi pending terbaru, tandai sisanya kedaluwarsa.
        $duplicates = DB::table('payment_transactions')
            ->select('payable_type', 'payable_id', 'gateway')
            ->where('status', 'PENDING')
            ->groupBy('payable_type', 'payable_id', 'gateway')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicates as $group) {
            $keepId = DB::table('payment_transactions')
                ->where('payable_type', $group->payable_type)
                ->where('payable_id', $group->payable_id)
                ->where('gateway', $group->gateway)
                ->where('status', 'PENDING')
                ->orderByDesc('created_at')
                ->value('id');

            DB::table('payment_transactions')
                ->where('payable_type', $group->payable_type)
                ->where('payable_id', $group->payable_id)
                ->where('gateway', $group->gateway)
                ->where('status', 'PENDING')
                ->where('id', '!=', $keepId)
                ->update(['status' => 'EXPIRED', 'updated_at' => now()]);
        }

        // Satu payable hanya boleh punya satu transaksi pending per gateway.
        // Ini menutup race condition double-charge saat checkout diklik dua kali.
        DB::statement(
            "CREATE UNIQUE INDEX payment_transactions_pending_unique
             ON payment_transactions (payable_type, payable_id, gateway)
             WHERE status = 'PENDING'"
        );
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS payment_transactions_pending_unique');
    }
};
