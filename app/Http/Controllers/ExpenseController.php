<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Models\ExpenseItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class ExpenseController extends Controller
{
    public function store(Request $request, EventProject $project): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'vendor_name' => ['nullable', 'string', 'max:150'],
            'amount' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $project->expenses()->create($data);

        return back()->with('success', 'Pengeluaran dicatat.');
    }

    public function destroy(EventProject $project, ExpenseItem $expense): RedirectResponse
    {
        Gate::authorize('update', $project);

        abort_unless($expense->project_id === $project->id, 404);

        $expense->delete();

        return back()->with('success', 'Pengeluaran dihapus.');
    }
}
