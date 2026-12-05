<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\File;
use App\Services\ProjectFileService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class ProjectFileTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_owner_can_upload_contract_and_download_it(): void
    {
        Storage::fake('local');

        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $response = $this->actingAs($user)->post(route('projects.files.store', $project), [
            'file' => UploadedFile::fake()->create('contract.pdf', 120, 'application/pdf'),
            'category' => 'contract',
        ]);

        $response->assertRedirect();

        $file = File::query()->firstOrFail();
        $this->assertSame($project->id, $file->attachable_id);
        $this->assertSame('contract', $file->category);
        $this->assertSame('contract.pdf', $file->original_name);
        Storage::disk('local')->assertExists($file->path);

        $url = app(ProjectFileService::class)->downloadUrl($file);

        $this->get($url)->assertOk()->assertDownload('contract.pdf');
    }

    public function test_download_requires_a_valid_signed_url(): void
    {
        Storage::fake('local');
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)->post(route('projects.files.store', $project), [
            'file' => UploadedFile::fake()->create('moodboard.jpg', 50, 'image/jpeg'),
            'category' => 'moodboard',
        ]);

        $file = File::query()->firstOrFail();

        $this->get(route('files.download', $file))->assertForbidden();
    }

    public function test_owner_can_delete_file(): void
    {
        Storage::fake('local');
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)->post(route('projects.files.store', $project), [
            'file' => UploadedFile::fake()->create('contract.pdf', 10, 'application/pdf'),
            'category' => 'contract',
        ]);

        $file = File::query()->firstOrFail();
        $path = $file->path;

        $this->actingAs($user)
            ->delete(route('projects.files.destroy', ['project' => $project, 'file' => $file]))
            ->assertRedirect();

        $this->assertDatabaseMissing('files', ['id' => $file->id]);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_file_upload_rejects_invalid_mime_type(): void
    {
        Storage::fake('local');
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);

        $this->actingAs($user)
            ->post(route('projects.files.store', $project), [
                'file' => UploadedFile::fake()->create('script.exe', 10, 'application/x-msdownload'),
                'category' => 'contract',
            ])
            ->assertSessionHasErrors('file');

        $this->assertDatabaseCount('files', 0);
    }
}
