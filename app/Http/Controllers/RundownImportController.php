<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\RundownImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class RundownImportController extends Controller
{
    public function store(
        Request $request,
        EventProject $project,
        RundownImportService $import,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $request->validate([
            'file' => ['required', 'file', 'max:5120', 'mimes:csv,txt,xlsx', 'extensions:csv,txt,xlsx'],
        ]);

        $count = $import->import($project, $request->file('file'));

        return back()->with('success', "{$count} sesi rundown berhasil diimpor.");
    }
}
