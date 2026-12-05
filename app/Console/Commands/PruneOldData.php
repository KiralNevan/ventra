<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\AuditLog;
use App\Models\EventProject;
use App\Models\RundownOpen;
use App\Models\WhatsAppMessage;
use Illuminate\Console\Command;

final class PruneOldData extends Command
{
    protected $signature = 'data:prune';

    protected $description = 'Delete data older than the configured retention window';

    public function handle(): int
    {
        $months = max(1, (int) config('data.retention_months', 12));
        $cutoff = now()->subMonths($months);

        $audit = AuditLog::query()->where('created_at', '<', $cutoff)->delete();
        $opens = RundownOpen::query()->withoutGlobalScope('organization')->where('opened_at', '<', $cutoff)->delete();
        $messages = WhatsAppMessage::query()->withoutGlobalScope('organization')->where('created_at', '<', $cutoff)->delete();
        $projects = EventProject::onlyTrashed()->where('deleted_at', '<', $cutoff)->forceDelete();

        $this->info("Pruned audit={$audit}, rundown_opens={$opens}, whatsapp={$messages}, projects={$projects} (retention {$months} months).");

        return self::SUCCESS;
    }
}
