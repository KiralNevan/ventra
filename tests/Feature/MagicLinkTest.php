<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Services\MagicLinkService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesVentraData;
use Tests\TestCase;

class MagicLinkTest extends TestCase
{
    use CreatesVentraData;
    use RefreshDatabase;

    public function test_issuing_a_new_link_keeps_previous_links_valid(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $links = app(MagicLinkService::class);

        $first = $links->issue($project, MagicLinkService::CLIENT);
        $second = $links->issue($project, MagicLinkService::CLIENT);

        $this->get(route('portal.show', ['token' => $first]))->assertOk();
        $this->get(route('portal.show', ['token' => $second]))->assertOk();
    }

    public function test_rotating_tokens_revokes_all_previous_links(): void
    {
        [$owner, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($owner, $organization);
        $links = app(MagicLinkService::class);
        $old = $links->issueBoth($project);

        $this->actingAs($owner)
            ->post(route('projects.tokens.rotate', $project))
            ->assertRedirect();

        $this->get(route('portal.show', ['token' => $old['client']]))->assertNotFound();
        $this->get(route('rundown.show', ['token' => $old['rundown']]))->assertNotFound();
    }

    public function test_magic_link_types_cannot_be_swapped(): void
    {
        [$user, $organization] = $this->userWithOrganization();
        $project = $this->projectFor($user, $organization);
        $links = app(MagicLinkService::class);

        $client = $links->issue($project, MagicLinkService::CLIENT);
        $rundown = $links->issue($project, MagicLinkService::RUNDOWN);

        $this->get(route('portal.show', ['token' => $client]))->assertOk();
        $this->get(route('portal.show', ['token' => $rundown]))->assertNotFound();
        $this->get(route('rundown.show', ['token' => $rundown]))->assertOk();
        $this->get(route('rundown.show', ['token' => $client]))->assertNotFound();
    }
}
