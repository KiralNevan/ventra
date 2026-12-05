<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Services\TwoFactorService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_enable_two_factor(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('two-factor.show'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/two-factor')
                ->where('enabled', false)
                ->has('qr_data_uri'));

        $secret = (string) session('two_factor_pending_secret');
        $this->assertNotSame('', $secret);

        $code = app(TwoFactorService::class)->code($secret);

        $this->actingAs($user)
            ->post(route('two-factor.enable'), ['code' => $code])
            ->assertRedirect(route('two-factor.show'));

        $user->refresh();
        $this->assertTrue($user->hasTwoFactorEnabled());
        $this->assertCount(8, $user->twoFactorRecoveryCodes());
        $this->assertDatabaseHas('audit_logs', ['action' => 'security.2fa_enabled']);
    }

    public function test_login_requires_two_factor_when_enabled(): void
    {
        [$user, $secret] = $this->userWithTwoFactor();

        $this->post(route('login'), [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('two-factor.challenge'));

        $this->assertGuest();

        $code = app(TwoFactorService::class)->code($secret);

        $this->post(route('two-factor.verify'), ['code' => $code])
            ->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_invalid_two_factor_code_is_rejected(): void
    {
        [$user] = $this->userWithTwoFactor();

        $this->post(route('login'), [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->from(route('two-factor.challenge'))
            ->post(route('two-factor.verify'), ['code' => 'invalid-code'])
            ->assertRedirect(route('two-factor.challenge'))
            ->assertSessionHasErrors('code');

        $this->assertGuest();
    }

    public function test_recovery_code_can_be_used_once(): void
    {
        [$user] = $this->userWithTwoFactor();
        $recoveryCode = $user->twoFactorRecoveryCodes()[0];

        $this->post(route('login'), [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->post(route('two-factor.verify'), ['code' => $recoveryCode])
            ->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);
        $this->assertCount(7, $user->fresh()->twoFactorRecoveryCodes());
    }

    public function test_disable_requires_correct_password(): void
    {
        [$user] = $this->userWithTwoFactor();

        $this->actingAs($user)
            ->post(route('two-factor.disable'), ['password' => 'wrong-password'])
            ->assertSessionHasErrors('password');

        $this->assertTrue($user->fresh()->hasTwoFactorEnabled());

        $this->actingAs($user)
            ->post(route('two-factor.disable'), ['password' => 'password'])
            ->assertRedirect(route('two-factor.show'));

        $this->assertFalse($user->fresh()->hasTwoFactorEnabled());
    }

    /**
     * @return array{0: User, 1: string}
     */
    private function userWithTwoFactor(): array
    {
        $user = User::factory()->create([
            'email' => 'twofactor@example.com',
            'password' => bcrypt('password'),
        ]);

        $service = app(TwoFactorService::class);
        $secret = $service->generateSecret();

        $user->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_recovery_codes' => $service->generateRecoveryCodes(),
            'two_factor_confirmed_at' => now(),
        ])->save();

        return [$user, $secret];
    }
}
