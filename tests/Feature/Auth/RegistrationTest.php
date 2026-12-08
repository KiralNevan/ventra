<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register()
    {
        $response = $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'terms' => true,
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $user = auth()->user()->fresh();

        $this->assertNotNull($user->terms_accepted_at);
        $this->assertSame((string) config('legal.version'), $user->terms_version);
    }

    public function test_registration_requires_terms_acceptance()
    {
        $this->post('/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasErrors('terms');

        $this->assertGuest();
    }

    public function test_legal_pages_can_be_rendered()
    {
        $this->get(route('legal.terms'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('legal/show')
                ->where('title', 'Syarat dan Ketentuan')
                ->where('html', fn (string $html): bool => str_contains($html, 'Tentang Ravlo')));

        $this->get(route('legal.privacy'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('legal/show')
                ->where('title', 'Kebijakan Privasi')
                ->where('html', fn (string $html): bool => str_contains($html, 'Data yang Kami Kumpulkan')));
    }
}
