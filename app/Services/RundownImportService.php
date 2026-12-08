<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Shuchkin\SimpleXLSX;

final class RundownImportService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function parse(EventProject $project, UploadedFile $file): array
    {
        $rows = $this->rows($file);

        while ($rows !== [] && $this->isEmptyRow($rows[0])) {
            array_shift($rows);
        }

        if ($rows === []) {
            throw ValidationException::withMessages(['file' => 'File rundown kosong.']);
        }

        $headerRow = array_shift($rows);
        $header = array_map(
            fn (mixed $value): string => $this->normalizeHeader($this->stringValue($value)),
            $headerRow,
        );
        $required = ['session', 'start', 'end'];

        foreach ($required as $column) {
            if (! in_array($column, $header, true)) {
                throw ValidationException::withMessages([
                    'file' => "Kolom wajib '{$column}' tidak ditemukan. Header: order,session,start,end,roles,notes",
                ]);
            }
        }

        $items = [];
        $errors = [];
        $rowNumber = 1;

        foreach ($rows as $row) {
            $rowNumber++;

            if ($this->isEmptyRow($row)) {
                continue;
            }

            $row = array_pad($row, count($header), null);
            $data = array_combine($header, array_slice($row, 0, count($header)));

            if ($data === false) {
                continue;
            }

            $session = $this->stringValue($data['session'] ?? '');
            $start = $this->normalizeTimeValue($data['start'] ?? '');
            $end = $this->normalizeTimeValue($data['end'] ?? '');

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
                'order_index' => $this->orderIndex($this->stringValue($data['order'] ?? ''), $rowNumber),
                'session_name' => $session,
                'scheduled_start' => $scheduledStart,
                'scheduled_end' => $scheduledEnd,
                'target_roles' => $this->roles($this->stringValue($data['roles'] ?? '')),
                'fixed_anchor' => $this->boolean($this->stringValue($data['fixed_anchor'] ?? '')),
                'notes' => $this->stringValue($data['notes'] ?? '') ?: null,
                'item_status' => 'PENDING',
            ];
        }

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

    /**
     * @return array<int, array<int, mixed>>
     */
    private function rows(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());

        if ($extension === 'xlsx') {
            return $this->xlsxRows($file);
        }

        if ($extension === 'xls') {
            throw ValidationException::withMessages([
                'file' => 'Format .xls lama tidak didukung. Simpan ulang sebagai .xlsx atau .csv.',
            ]);
        }

        return $this->csvRows($file);
    }

    /**
     * @return array<int, array<int, mixed>>
     */
    private function csvRows(UploadedFile $file): array
    {
        $handle = fopen($file->getRealPath(), 'r');

        if ($handle === false) {
            throw ValidationException::withMessages(['file' => 'File tidak bisa dibaca.']);
        }

        $rows = [];

        while (($row = fgetcsv($handle)) !== false) {
            $rows[] = $row;
        }

        fclose($handle);

        return $rows;
    }

    /**
     * @return array<int, array<int, mixed>>
     */
    private function xlsxRows(UploadedFile $file): array
    {
        $xlsx = SimpleXLSX::parse($file->getRealPath());

        if ($xlsx === false) {
            throw ValidationException::withMessages([
                'file' => SimpleXLSX::parseError() ?: 'File XLSX tidak bisa dibaca.',
            ]);
        }

        return $xlsx->rows(0);
    }

    private function normalizeHeader(string $header): string
    {
        return strtolower(trim(str_replace("\xEF\xBB\xBF", '', $header)));
    }

    private function stringValue(mixed $value): string
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d H:i:s');
        }

        if (is_bool($value)) {
            return $value ? '1' : '';
        }

        return trim((string) ($value ?? ''));
    }

    private function normalizeTimeValue(mixed $value): string
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('H:i');
        }

        if (is_int($value) || is_float($value)) {
            $serial = (float) $value;

            // Excel menyimpan jam sebagai pecahan hari (0.5 = 12:00).
            if ($serial >= 0 && $serial < 1) {
                return gmdate('H:i', (int) round($serial * 86400));
            }

            // Toleransi untuk sel yang diketik sebagai angka jam (9 = 09:00).
            if ($serial >= 1 && $serial < 24 && floor($serial) === $serial) {
                return sprintf('%02d:00', (int) $serial);
            }

            if ($serial > 0) {
                return Carbon::create(1899, 12, 30, 0, 0, 0, 'UTC')
                    ->addSeconds((int) round($serial * 86400))
                    ->format('Y-m-d H:i:s');
            }
        }

        return trim((string) ($value ?? ''));
    }

    /**
     * @param  array<int, mixed>  $row
     */
    private function isEmptyRow(array $row): bool
    {
        foreach ($row as $value) {
            if ($this->stringValue($value) !== '') {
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

    private function orderIndex(string $value, int $rowNumber): int
    {
        return $value !== '' && is_numeric($value) ? (int) $value : $rowNumber;
    }

    /**
     * @return array<int, string>
     */
    private function roles(string $value): array
    {
        $roles = preg_split('/[,;]/', $value) ?: [];
        $roles = array_values(array_filter(array_map(
            fn (string $role): string => strtoupper(trim($role)),
            $roles,
        )));

        return $roles === [] ? ['ALL'] : $roles;
    }

    private function boolean(string $value): bool
    {
        return in_array(strtolower($value), ['1', 'true', 'yes', 'ya'], true);
    }
}
