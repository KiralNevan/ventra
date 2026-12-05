<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\EventProject;
use App\Models\File;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

final class ProjectFileService
{
    public function store(
        EventProject $project,
        UploadedFile $file,
        string $category,
        ?int $uploadedBy,
    ): File {
        $path = $file->store("projects/{$project->id}/{$category}", 'local');

        return $project->files()->create([
            'organization_id' => $project->organization_id,
            'category' => $category,
            'original_name' => $file->getClientOriginalName(),
            'path' => $path,
            'mime_type' => $file->getClientMimeType(),
            'size' => $file->getSize() ?: 0,
            'uploaded_by' => $uploadedBy,
        ]);
    }

    public function delete(File $file): void
    {
        Storage::disk('local')->delete($file->path);
        $file->delete();
    }

    public function downloadUrl(File $file): string
    {
        return URL::temporarySignedRoute(
            'files.download',
            now()->addMinutes(30),
            ['file' => $file->id],
        );
    }
}
