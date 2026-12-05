<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\File;
use App\Services\ProjectFileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ProjectFileController extends Controller
{
    public function store(
        Request $request,
        EventProject $project,
        ProjectFileService $files,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp'],
            'category' => ['required', 'in:contract,moodboard'],
        ]);

        $files->store(
            $project,
            $request->file('file'),
            $data['category'],
            $request->user()->id,
        );

        return back()->with('success', 'Dokumen berhasil diunggah.');
    }

    public function destroy(
        EventProject $project,
        File $file,
        ProjectFileService $files,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        abort_unless(
            $file->attachable_type === $project->getMorphClass()
            && $file->attachable_id === $project->id,
            404,
        );

        $files->delete($file);

        return back()->with('success', 'Dokumen dihapus.');
    }

    public function download(File $file): StreamedResponse
    {
        abort_unless(Storage::disk('local')->exists($file->path), 404);

        return Storage::disk('local')->download($file->path, $file->original_name);
    }
}
