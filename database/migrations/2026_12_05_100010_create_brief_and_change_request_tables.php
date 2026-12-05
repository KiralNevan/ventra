<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brief_documents', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->unique()->constrained('event_projects')->cascadeOnDelete();
            $table->text('content')->default('');
            $table->string('status', 20)->default('DRAFT');
            $table->unsignedInteger('version')->default(1);
            $table->timestamp('locked_at')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('brief_versions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('brief_id')->constrained('brief_documents')->cascadeOnDelete();
            $table->unsignedInteger('version');
            $table->text('content');
            $table->timestamp('locked_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['brief_id', 'version']);
        });

        Schema::create('change_requests', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->constrained('event_projects')->cascadeOnDelete();
            $table->foreignUuid('brief_id')->constrained('brief_documents')->cascadeOnDelete();
            $table->string('requested_by', 20);
            $table->text('description');
            $table->unsignedBigInteger('extra_fee')->default(0);
            $table->string('status', 30)->default('PENDING');
            $table->timestamp('client_approved_at')->nullable();
            $table->timestamp('eo_approved_at')->nullable();
            $table->foreignUuid('payment_term_id')->nullable()->constrained('payment_terms')->nullOnDelete();
            $table->timestamp('applied_at')->nullable();
            $table->timestamps();

            $table->index(['project_id', 'status']);
        });

        Schema::table('event_projects', function (Blueprint $table): void {
            $table->timestamp('contract_accepted_at')->nullable();
            $table->string('contract_accepted_ip', 45)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('event_projects', function (Blueprint $table): void {
            $table->dropColumn(['contract_accepted_at', 'contract_accepted_ip']);
        });

        Schema::dropIfExists('change_requests');
        Schema::dropIfExists('brief_versions');
        Schema::dropIfExists('brief_documents');
    }
};
