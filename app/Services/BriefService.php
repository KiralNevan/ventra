<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\BriefStatus;
use App\Enums\ChangeRequestRequester;
use App\Enums\ChangeRequestStatus;
use App\Enums\PaymentTermStatus;
use App\Models\BriefDocument;
use App\Models\ChangeRequest;
use App\Models\EventProject;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class BriefService
{
    public function ensure(EventProject $project, ?int $userId = null): BriefDocument
    {
        $brief = $project->brief()->first();

        if ($brief !== null) {
            return $brief;
        }

        $brief = $project->brief()->create([
            'content' => '',
            'status' => BriefStatus::DRAFT,
            'version' => 1,
            'updated_by' => $userId,
        ]);

        $brief->versions()->create([
            'version' => 1,
            'content' => '',
            'created_by' => $userId,
        ]);

        return $brief;
    }

    public function update(EventProject $project, string $content, ?int $userId = null): BriefDocument
    {
        $brief = $this->ensure($project, $userId);

        if ($brief->isLocked()) {
            throw ValidationException::withMessages([
                'content' => 'Brief sudah dikunci. Gunakan change request untuk perubahan.',
            ]);
        }

        DB::transaction(function () use ($brief, $content, $userId): void {
            // Kunci baris brief agar dua update paralel tidak memakai nomor
            // versi yang sama dan melanggar unique (brief_id, version).
            $locked = BriefDocument::query()
                ->whereKey($brief->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->isLocked()) {
                throw ValidationException::withMessages([
                    'content' => 'Brief sudah dikunci. Gunakan change request untuk perubahan.',
                ]);
            }

            $locked->forceFill([
                'content' => $content,
                'updated_by' => $userId,
            ])->save();

            $locked->increment('version');

            $locked->versions()->create([
                'version' => $locked->version,
                'content' => $content,
                'created_by' => $userId,
            ]);
        });

        return $brief->refresh();
    }

    public function lock(EventProject $project, ?int $userId = null): BriefDocument
    {
        $brief = $this->ensure($project, $userId);

        if ($brief->isLocked()) {
            return $brief;
        }

        DB::transaction(function () use ($brief, $userId): void {
            $locked = BriefDocument::query()
                ->whereKey($brief->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->isLocked()) {
                return;
            }

            $locked->forceFill([
                'status' => BriefStatus::LOCKED,
                'locked_at' => now(),
                'updated_by' => $userId,
            ])->save();

            $locked->increment('version');

            $locked->versions()->create([
                'version' => $locked->version,
                'content' => $locked->content,
                'locked_at' => now(),
                'created_by' => $userId,
            ]);
        });

        return $brief->refresh();
    }

    public function createChangeRequest(
        EventProject $project,
        ChangeRequestRequester $requester,
        string $description,
        int $extraFee,
        ?int $userId = null,
    ): ChangeRequest {
        $brief = $this->ensure($project, $userId);

        return DB::transaction(function () use ($project, $brief, $requester, $description, $extraFee): ChangeRequest {
            $isClient = $requester === ChangeRequestRequester::CLIENT;

            return $brief->changeRequests()->create([
                'project_id' => $project->id,
                'requested_by' => $requester,
                'description' => $description,
                'extra_fee' => max(0, $extraFee),
                'status' => $isClient
                    ? ChangeRequestStatus::PENDING_EO
                    : ChangeRequestStatus::PENDING_CLIENT,
                'client_approved_at' => $isClient ? now() : null,
                'eo_approved_at' => $isClient ? null : now(),
            ]);
        });
    }

    public function setFee(ChangeRequest $changeRequest, int $fee): ChangeRequest
    {
        if ($changeRequest->status === ChangeRequestStatus::APPLIED) {
            throw ValidationException::withMessages([
                'extra_fee' => 'Change request sudah diterapkan.',
            ]);
        }

        $changeRequest->forceFill(['extra_fee' => max(0, $fee)])->save();

        if ($changeRequest->paymentTerm !== null) {
            $changeRequest->paymentTerm->forceFill(['amount' => max(0, $fee)])->save();
        }

        return $changeRequest->refresh();
    }

    public function approve(ChangeRequest $changeRequest, ChangeRequestRequester $party): ChangeRequest
    {
        if ($changeRequest->status === ChangeRequestStatus::APPLIED) {
            return $changeRequest;
        }

        if ($changeRequest->status === ChangeRequestStatus::REJECTED) {
            throw ValidationException::withMessages([
                'status' => 'Change request sudah ditolak dan tidak bisa disetujui lagi.',
            ]);
        }

        DB::transaction(function () use ($changeRequest, $party): void {
            if ($party === ChangeRequestRequester::CLIENT) {
                $changeRequest->forceFill([
                    'client_approved_at' => $changeRequest->client_approved_at ?? now(),
                ])->save();
            } else {
                $changeRequest->forceFill([
                    'eo_approved_at' => $changeRequest->eo_approved_at ?? now(),
                ])->save();
            }

            $changeRequest->refresh();

            if (! $changeRequest->hasBothApprovals()) {
                return;
            }

            $changeRequest->forceFill(['status' => ChangeRequestStatus::APPROVED])->save();

            if ($changeRequest->extra_fee === 0) {
                $this->apply($changeRequest);

                return;
            }

            $this->ensurePaymentTerm($changeRequest);
        });

        return $changeRequest->refresh();
    }

    public function reject(ChangeRequest $changeRequest): ChangeRequest
    {
        if ($changeRequest->status === ChangeRequestStatus::APPLIED) {
            return $changeRequest;
        }

        $changeRequest->forceFill([
            'status' => ChangeRequestStatus::REJECTED,
        ])->save();

        return $changeRequest->refresh();
    }

    public function apply(ChangeRequest $changeRequest): ChangeRequest
    {
        if ($changeRequest->status === ChangeRequestStatus::APPLIED) {
            return $changeRequest;
        }

        DB::transaction(function () use ($changeRequest): void {
            $brief = $changeRequest->brief;
            $content = trim($brief->content."\n\n[Change Request] ".$changeRequest->description);

            $brief->forceFill(['content' => $content])->save();
            $brief->increment('version');

            $brief->versions()->create([
                'version' => $brief->version,
                'content' => $content,
            ]);

            $changeRequest->forceFill([
                'status' => ChangeRequestStatus::APPLIED,
                'applied_at' => now(),
            ])->save();
        });

        return $changeRequest->refresh();
    }

    private function ensurePaymentTerm(ChangeRequest $changeRequest): void
    {
        if ($changeRequest->payment_term_id !== null) {
            return;
        }

        $project = $changeRequest->project;
        $dueDate = $project->event_date->copy()->subDay();
        $dueDate = $dueDate->isPast() ? today() : $dueDate;

        $term = $project->paymentTerms()->create([
            'label' => 'Change Request: '.(string) str($changeRequest->description)->limit(60),
            'amount' => $changeRequest->extra_fee,
            'due_date' => $dueDate->toDateString(),
            'payment_status' => PaymentTermStatus::UNPAID,
        ]);

        $changeRequest->forceFill(['payment_term_id' => $term->id])->save();
    }
}
