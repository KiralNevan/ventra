<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RundownStreamTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_token_stream_sends_initial_snapshot_once(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $response = $this->get(route('rundown.stream', ['token' => $token, 'once' => 1]));

        $response->assertOk();
        $this->assertStringContainsString('text/event-stream', (string) $response->headers->get('content-type'));
        $content = $response->streamedContent();
        $this->assertStringContainsString('event: snapshot', $content);
        $this->assertStringContainsString('"version"', $content);
        $this->assertStringContainsString('"items"', $content);
    }

    public function test_qr_stream_sends_initial_snapshot_once(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $slug = app(MagicLinkService::class)->ensureRundownQrSlug($project);

        $response = $this->get(route('rundown.qr.stream', ['slug' => $slug, 'once' => 1]));

        $response->assertOk();
        $this->assertStringContainsString('event: snapshot', $response->streamedContent());
    }

    public function test_invalid_stream_token_returns_404(): void
    {
        $this->get(route('rundown.stream', ['token' => 'invalid', 'once' => 1]))->assertNotFound();
        $this->get(route('rundown.qr.stream', ['slug' => 'invalid', 'once' => 1]))->assertNotFound();
    }

    public function test_rundown_page_receives_stream_url_when_sse_enabled(): void
    {
        config(['realtime.driver' => 'sse']);

        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('rundown.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('rundown/show')
                ->where('stream_url', route('rundown.stream', ['token' => $token]))
                ->where('snapshot_url', route('rundown.snapshot', ['token' => $token])));
    }
}
