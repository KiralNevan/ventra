<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ProjectStatus;
use App\Models\EventProject;
use App\Models\File;
use App\Models\RundownItem;
use App\Services\CurrentOrganization;
use App\Services\MagicLinkService;
use App\Services\ProjectFileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

final class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();

        $projects = EventProject::query()
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('client_name', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('event_date')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (EventProject $project): array => $this->summary($project));

        return Inertia::render('projects/index', [
            'projects' => $projects,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('create', EventProject::class);

        return Inertia::render('projects/create');
    }

    public function store(Request $request, MagicLinkService $links): RedirectResponse
    {
        Gate::authorize('create', EventProject::class);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'client_name' => ['required', 'string', 'max:150'],
            'client_phone' => ['required', 'string', 'max:30'],
            'event_date' => ['required', 'date'],
            'venue' => ['nullable', 'string', 'max:255'],
            'contract_value' => ['nullable', 'integer', 'min:0'],
            'description' => ['nullable', 'string', 'max:2000'],
            'portal_pin' => ['nullable', 'digits:4'],
        ]);

        $organization = app(CurrentOrganization::class)->require();
        $pin = $data['portal_pin'] ?? null;
        unset($data['portal_pin']);

        $project = EventProject::create([
            ...$data,
            'organization_id' => $organization->id,
            'created_by' => $request->user()->id,
            'contract_value' => $data['contract_value'] ?? 0,
            'status' => ProjectStatus::DRAFT,
            'timezone' => 'Asia/Jakarta',
            'portal_pin_hash' => filled($pin) ? Hash::make((string) $pin) : null,
        ]);

        $tokens = $links->issueBoth($project);

        return to_route('projects.show', $project)
            ->with('success', 'Proyek berhasil dibuat.')
            ->with('client_url', $links->clientUrl($tokens[MagicLinkService::CLIENT]))
            ->with('rundown_url', $links->rundownUrl($tokens[MagicLinkService::RUNDOWN]));
    }

    public function show(EventProject $project): Response
    {
        Gate::authorize('view', $project);

        $fileUrls = app(ProjectFileService::class);

        $projectFiles = $project->files()
            ->latest()
            ->get()
            ->map(fn (File $file): array => [
                'id' => $file->id,
                'category' => $file->category,
                'name' => $file->original_name,
                'mime_type' => $file->mime_type,
                'size' => $file->size,
                'url' => $fileUrls->downloadUrl($file),
            ])
            ->all();

        $rundownItems = $project->rundownItems()
            ->get()
            ->map(fn (RundownItem $item): array => $this->rundownItem($project, $item))
            ->all();

        $sourceProjects = EventProject::query()
            ->whereKeyNot($project->getKey())
            ->orderByDesc('event_date')
            ->take(10)
            ->get()
            ->map(fn (EventProject $source): array => [
                'id' => $source->id,
                'title' => $source->title,
                'event_date' => $source->event_date?->toDateString(),
            ])
            ->all();

        return Inertia::render('projects/show', [
            'project' => $this->detail($project),
            'files' => $projectFiles,
            'rundownItems' => $rundownItems,
            'sourceProjects' => $sourceProjects,
        ]);
    }

    public function update(Request $request, EventProject $project): RedirectResponse
    {
        Gate::authorize('update', $project);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'client_name' => ['required', 'string', 'max:150'],
            'client_phone' => ['required', 'string', 'max:30'],
            'event_date' => ['required', 'date'],
            'venue' => ['nullable', 'string', 'max:255'],
            'contract_value' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::enum(ProjectStatus::class)],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $project->update([
            ...Arr::except($data, ['contract_value']),
            'contract_value' => $data['contract_value'] ?? 0,
        ]);

        return back()->with('success', 'Proyek diperbarui.');
    }

    public function destroy(EventProject $project): RedirectResponse
    {
        Gate::authorize('delete', $project);

        $project->delete();

        return to_route('projects.index')->with('success', 'Proyek diarsipkan.');
    }

    public function rotateTokens(EventProject $project, MagicLinkService $links): RedirectResponse
    {
        Gate::authorize('update', $project);

        $tokens = $links->issueBoth($project);

        return back()
            ->with('success', 'Link portal dan rundown diperbarui.')
            ->with('client_url', $links->clientUrl($tokens[MagicLinkService::CLIENT]))
            ->with('rundown_url', $links->rundownUrl($tokens[MagicLinkService::RUNDOWN]));
    }

    /**
     * @return array<string, mixed>
     */
    private function summary(EventProject $project): array
    {
        return [
            'id' => $project->id,
            'title' => $project->title,
            'client_name' => $project->client_name,
            'event_date' => $project->event_date?->toDateString(),
            'venue' => $project->venue,
            'status' => $project->status->value,
            'status_label' => $project->status->label(),
            'contract_value' => $project->contract_value,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function detail(EventProject $project): array
    {
        return [
            ...$this->summary($project),
            'client_phone' => $project->client_phone,
            'description' => $project->description,
            'timezone' => $project->timezone,
            'version' => $project->version,
            'has_portal_pin' => $project->hasPortalPin(),
            'token_expires_at' => $project->token_expires_at?->toIso8601String(),
            'created_at' => $project->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function rundownItem(EventProject $project, RundownItem $item): array
    {
        return [
            'id' => $item->id,
            'order_index' => $item->order_index,
            'session_name' => $item->session_name,
            'start' => $item->scheduled_start?->copy()->timezone($project->timezone)->format('H:i'),
            'end' => $item->scheduled_end?->copy()->timezone($project->timezone)->format('H:i'),
            'target_roles' => $item->target_roles ?? ['ALL'],
            'fixed_anchor' => $item->fixed_anchor,
            'notes' => $item->notes,
            'item_status' => $item->item_status,
        ];
    }
}
