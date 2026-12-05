<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Services\MagicLinkService;
use App\Services\RealtimeTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class RealtimeGatewayTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_token_contains_project_and_valid_signature(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);

        $token = app(RealtimeTokenService::class)->token($project);
        [$payload, $signature] = explode('.', $token, 2);

        $decoded = json_decode(base64_decode(strtr($payload, '-_', '+/')), true);
        $this->assertSame($project->id, $decoded['project_id']);
        $this->assertGreaterThan(time(), $decoded['exp']);

        $expected = hash_hmac('sha256', $payload, (string) config('realtime.rust.secret'), true);
        $this->assertTrue(hash_equals($expected, base64_decode(strtr($signature, '-_', '+/'))));
    }

    public function test_rundown_page_uses_rust_stream_url_when_enabled(): void
    {
        config([
            'realtime.driver' => 'rust',
            'realtime.rust.enabled' => true,
            'realtime.rust.url' => 'http://127.0.0.1:8081',
        ]);

        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $token = app(MagicLinkService::class)->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('rundown.show', ['token' => $token]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stream_url', fn (string $url): bool => str_starts_with($url, 'http://127.0.0.1:8081/stream/'.$project->id.'?token=')));
    }
}
