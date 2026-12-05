<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class RundownImportService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function parse(EventProject $project, UploadedFile $file): array
    {
        $handle = fopen($file->getRealPath(), 'r');

        if ($handle === false) {
            throw ValidationException::withMessages(['file' => 'File tidak bisa dibaca.']);
        }

        $header = fgetcsv($handle);

        if ($header === false || $header === [null]) {
            fclose($handle);

            throw ValidationException::withMessages(['file' => 'File CSV kosong.']);
        }

        $header = array_map(fn ($value): string => $this->normalizeHeader((string) $value), $header);
        $required = ['session', 'start', 'end'];

        foreach ($required as $column) {
            if (! in_array($column, $header, true)) {
                fclose($handle);

                throw ValidationException::withMessages([
                    'file' => "Kolom wajib '{$column}' tidak ditemukan. Header: order,session,start,end,roles,notes",
                ]);
            }
        }

        $items = [];
        $errors = [];
        $rowNumber = 1;

        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;

            if ($this->isEmptyRow($row)) {
                continue;
            }

            $row = array_pad($row, count($header), null);
            /** @var array<string, string|null> $data */
            $data = array_combine($header, array_slice($row, 0, count($header)));

            $session = trim((string) ($data['session'] ?? ''));
            $start = trim((string) ($data['start'] ?? ''));
            $end = trim((string) ($data['end'] ?? ''));

            if ($session === '') {
                $errors[] = "Baris {$rowNumber}: nama sesi kosong.";

                continue;
            }

            if ($start === '' || $end === '') {
                $errors[] = "Baris {$rowNumber}: jam mulai/selesai kosong.";

                continue;
            }

            try {
                $scheduledStart = $this->parseDateTime($project, $start);
                $scheduledEnd = $this->parseDateTime($project, $end);
            } catch (\Throwable) {
                $errors[] = "Baris {$rowNumber}: format jam tidak valid (gunakan HH:MM).";

                continue;
            }

            if ($scheduledEnd->lessThanOrEqualTo($scheduledStart)) {
                $scheduledEnd->addDay();
            }

            $items[] = [
                'order_index' => $this->orderIndex($data['order'] ?? null, $rowNumber),
                'session_name' => $session,
                'scheduled_start' => $scheduledStart,
                'scheduled_end' => $scheduledEnd,
                'target_roles' => $this->roles($data['roles'] ?? null),
                'fixed_anchor' => $this->boolean($data['fixed_anchor'] ?? null),
                'notes' => trim((string) ($data['notes'] ?? '')) ?: null,
                'item_status' => 'PENDING',
            ];
        }

        fclose($handle);

        if ($errors !== []) {
            throw ValidationException::withMessages(['file' => $errors]);
        }

        if ($items === []) {
            throw ValidationException::withMessages(['file' => 'Tidak ada baris rundown yang valid.']);
        }

        usort($items, fn (array $a, array $b): int => $a['scheduled_start']->timestamp <=> $b['scheduled_start']->timestamp);

        return $items;
    }

    public function import(EventProject $project, UploadedFile $file): int
    {
        $items = $this->parse($project, $file);

        DB::transaction(function () use ($project, $items): void {
            $project->rundownItems()->delete();

            foreach ($items as $item) {
                $project->rundownItems()->create($item);
            }

            $project->increment('version');
        });

        return count($items);
    }

    private function normalizeHeader(string $header): string
    {
        return strtolower(trim(str_replace("\xEF\xBB\xBF", '', $header)));
    }

    /**
     * @param  array<int, string|null>  $row
     */
    private function isEmptyRow(array $row): bool
    {
        foreach ($row as $value) {
            if (trim((string) $value) !== '') {
                return false;
            }
        }

        return true;
    }

    private function parseDateTime(EventProject $project, string $time): Carbon
    {
        if (preg_match('/^\d{1,2}:\d{2}(:\d{2})?$/', $time) === 1) {
            return Carbon::parse(
                $project->event_date->format('Y-m-d').' '.$time,
                $project->timezone ?: config('app.timezone'),
            );
        }

        return Carbon::parse($time, $project->timezone ?: config('app.timezone'));
    }

    private function orderIndex(?string $value, int $rowNumber): int
    {
        $value = trim((string) $value);

        return $value !== '' && is_numeric($value) ? (int) $value : $rowNumber;
    }

    /**
     * @return array<int, string>
     */
    private function roles(?string $value): array
    {
        $roles = preg_split('/[,;]/', (string) $value) ?: [];
        $roles = array_values(array_filter(array_map(
            fn (string $role): string => strtoupper(trim($role)),
            $roles,
        )));

        return $roles === [] ? ['ALL'] : $roles;
    }

    private function boolean(?string $value): bool
    {
        return in_array(strtolower(trim((string) $value)), ['1', 'true', 'yes', 'ya'], true);
    }
}
