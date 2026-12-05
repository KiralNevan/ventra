<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\PaymentTermStatus;
use App\Models\EventProject;
use App\Models\PaymentTerm;
use App\Services\PaymentTermService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class PaymentTermController extends Controller
{
    public function store(
        Request $request,
        EventProject $project,
        PaymentTermService $terms,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'label' => ['required', 'string', 'max:100'],
            'amount' => ['required', 'integer', 'min:0'],
            'due_date' => ['required', 'date'],
        ]);

        $terms->create($project, $data['label'], (int) $data['amount'], $data['due_date']);

        return back()->with('success', 'Termin ditambahkan.');
    }

    public function destroy(EventProject $project, PaymentTerm $term): RedirectResponse
    {
        Gate::authorize('update', $project);

        abort_unless($term->project_id === $project->id, 404);

        if ($term->payment_status === PaymentTermStatus::PAID) {
            return back()->with('error', 'Termin yang sudah lunas tidak bisa dihapus.');
        }

        $term->delete();

        return back()->with('success', 'Termin dihapus.');
    }

    public function verify(
        EventProject $project,
        PaymentTerm $term,
        PaymentTermService $terms,
    ): RedirectResponse {
        Gate::authorize('update', $project);

        abort_unless($term->project_id === $project->id, 404);

        $terms->verifyManual($term);

        return back()->with('success', 'Termin ditandai lunas.');
    }
}
