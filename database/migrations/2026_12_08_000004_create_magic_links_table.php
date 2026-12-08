<?php

declare(strict_types=1);

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('magic_links', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->string('type', 20);
            $table->string('token_hash', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['project_id', 'type']);
        });

        $now = now();

        DB::table('event_projects')
            ->select('id', 'client_token_hash', 'rundown_token_hash', 'token_expires_at')
            ->where(function ($query): void {
                $query->whereNotNull('client_token_hash')
                    ->orWhereNotNull('rundown_token_hash');
            })
            ->orderBy('id')
            ->chunk(100, function ($projects) use ($now): void {
                $rows = [];

                foreach ($projects as $project) {
                    $expiresAt = $project->token_expires_at !== null
                        ? Carbon::parse($project->token_expires_at)
                        : $now->copy()->addDays(30);

                    if ($project->client_token_hash !== null) {
                        $rows[] = [
                            'id' => (string) Str::uuid(),
                            'project_id' => $project->id,
                            'type' => 'client',
                            'token_hash' => $project->client_token_hash,
                            'expires_at' => $expiresAt,
                            'revoked_at' => null,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }

                    if ($project->rundown_token_hash !== null) {
                        $rows[] = [
                            'id' => (string) Str::uuid(),
                            'project_id' => $project->id,
                            'type' => 'rundown',
                            'token_hash' => $project->rundown_token_hash,
                            'expires_at' => $expiresAt,
                            'revoked_at' => null,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }
                }

                if ($rows !== []) {
                    DB::table('magic_links')->insert($rows);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('magic_links');
    }
};
