<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\RundownItem;
use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownImportTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_import_rundown_from_csv(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $csv = "order,session,start,end,roles,notes\n"
            ."1,Akad Nikah,09:00,10:00,\"MC;Foto/Video\",Prosesi utama\n"
            ."2,Makan Siang,10:00,11:00,ALL,\n";

        $response = $this->actingAs($user)->post(route('projects.rundown.import', $project), [
            'file' => UploadedFile::fake()->createWithContent('rundown.csv', $csv),
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $items = $project->rundownItems()->get();

        $this->assertCount(2, $items);
        $this->assertSame('Akad Nikah', $items[0]->session_name);
        $this->assertSame('09:00', $items[0]->scheduled_start->format('H:i'));
        $this->assertSame('10:00', $items[0]->scheduled_end->format('H:i'));
        $this->assertSame(['MC', 'FOTO/VIDEO'], $items[0]->target_roles);
        $this->assertSame(1, $project->fresh()->version);
    }

    public function test_import_replaces_existing_rundown(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        RundownItem::create([
            'project_id' => $project->id,
            'order_index' => 1,
            'session_name' => 'Sesi Lama',
            'scheduled_start' => now()->setTime(8, 0),
            'scheduled_end' => now()->setTime(9, 0),
            'target_roles' => ['ALL'],
        ]);

        $csv = "session,start,end\nSesi Baru,09:00,10:00\n";

        $this->actingAs($user)->post(route('projects.rundown.import', $project), [
            'file' => UploadedFile::fake()->createWithContent('rundown.csv', $csv),
        ])->assertRedirect();

        $items = $project->rundownItems()->get();

        $this->assertCount(1, $items);
        $this->assertSame('Sesi Baru', $items[0]->session_name);
        $this->assertDatabaseMissing('rundown_items', ['session_name' => 'Sesi Lama']);
    }

    public function test_invalid_csv_header_is_rejected(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->post(route('projects.rundown.import', $project), [
                'file' => UploadedFile::fake()->createWithContent('rundown.csv', "foo,bar\n1,2\n"),
            ])
            ->assertSessionHasErrors('file');

        $this->assertDatabaseCount('rundown_items', 0);
    }

    public function test_owner_can_copy_rundown_from_previous_event(): void
    {
        [$user, $organization] = $this->userWithOrganization();

        $source = $this->projectFor($user, $organization, [
            'title' => 'Acara Sumber',
            'event_date' => now()->addDays(7)->toDateString(),
        ]);
        $target = $this->projectFor($user, $organization, [
            'title' => 'Acara Target',
            'event_date' => now()->addDays(14)->toDateString(),
        ]);

        RundownItem::create([
            'project_id' => $source->id,
            'order_index' => 1,
            'session_name' => 'Akad',
            'scheduled_start' => $source->event_date->copy()->setTime(9, 0),
            'scheduled_end' => $source->event_date->copy()->setTime(10, 0),
            'target_roles' => ['MC'],
        ]);

        $this->actingAs($user)
            ->post(route('projects.rundown.copy', $target), [
                'source_project_id' => $source->id,
            ])
            ->assertRedirect();

        $items = $target->rundownItems()->get();

        $this->assertCount(1, $items);
        $this->assertSame('Akad', $items[0]->session_name);
        $this->assertSame($target->event_date->format('Y-m-d'), $items[0]->scheduled_start->format('Y-m-d'));
    }

    public function test_rundown_token_page_shows_imported_items(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        RundownItem::create([
            'project_id' => $project->id,
            'order_index' => 1,
            'session_name' => 'Akad',
            'scheduled_start' => now()->setTime(9, 0),
            'scheduled_end' => now()->setTime(10, 0),
            'target_roles' => ['MC'],
        ]);

        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('rundown.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('rundown/show')
                ->has('items', 1)
                ->where('items.0.session_name', 'Akad'));
    }
}
