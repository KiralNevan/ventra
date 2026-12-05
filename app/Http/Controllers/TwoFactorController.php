<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuditLogger;
use App\Services\TwoFactorService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

final class TwoFactorController extends Controller
{
    public function show(Request $request, TwoFactorService $twoFactor): Response
    {
        $user = $request->user();
        $enabled = $user->hasTwoFactorEnabled();
        $recoveryCodes = $request->session()->pull('two_factor_recovery_codes', []);

        if ($enabled) {
            return Inertia::render('settings/two-factor', [
                'enabled' => true,
                'secret' => null,
                'otpauth_url' => null,
                'qr_data_uri' => null,
                'confirmed_at' => $user->two_factor_confirmed_at?->copy()->locale('id')->translatedFormat('d F Y, H:i'),
                'recovery_codes_count' => count($user->twoFactorRecoveryCodes()),
                'recovery_codes' => is_array($recoveryCodes) ? $recoveryCodes : [],
            ]);
        }

        $secret = $request->session()->get('two_factor_pending_secret');

        if (! is_string($secret) || $secret === '') {
            $secret = $twoFactor->generateSecret();
            $request->session()->put('two_factor_pending_secret', $secret);
        }

        return Inertia::render('settings/two-factor', [
            'enabled' => false,
            'secret' => $secret,
            'otpauth_url' => $twoFactor->otpauthUrl($user, $secret),
            'qr_data_uri' => $twoFactor->qrDataUri($user, $secret),
            'confirmed_at' => null,
            'recovery_codes_count' => 0,
            'recovery_codes' => [],
        ]);
    }

    public function enable(Request $request, TwoFactorService $twoFactor, AuditLogger $audit): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:10'],
        ]);

        $user = $request->user();
        $secret = $request->session()->get('two_factor_pending_secret');

        if (! is_string($secret) || $secret === '' || ! $twoFactor->verify($secret, $data['code'])) {
            return back()->withErrors(['code' => 'Kode autentikator tidak valid. Coba lagi.']);
        }

        $recoveryCodes = $twoFactor->generateRecoveryCodes();

        $user->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_recovery_codes' => $recoveryCodes,
            'two_factor_confirmed_at' => now(),
        ])->save();

        $request->session()->forget('two_factor_pending_secret');
        $audit->log('security.2fa_enabled', $user);

        return to_route('two-factor.show')
            ->with('success', 'Autentikasi dua faktor aktif.')
            ->with('two_factor_recovery_codes', $recoveryCodes);
    }

    public function disable(Request $request, AuditLogger $audit): RedirectResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string'],
        ]);

        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($data['password'], $user->password)) {
            return back()->withErrors(['password' => 'Password tidak cocok.']);
        }

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        $request->session()->forget('two_factor_pending_secret');
        $audit->log('security.2fa_disabled', $user);

        return to_route('two-factor.show')->with('success', 'Autentikasi dua faktor dinonaktifkan.');
    }

    public function challenge(Request $request): Response|RedirectResponse
    {
        if ($request->session()->get('two_factor_user_id') === null) {
            return to_route('login');
        }

        return Inertia::render('auth/two-factor-challenge');
    }

    public function verify(Request $request, TwoFactorService $twoFactor): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20'],
        ]);

        $userId = $request->session()->get('two_factor_user_id');
        $user = $userId !== null ? User::query()->find($userId) : null;

        if ($user === null) {
            return to_route('login');
        }

        $valid = $user->two_factor_secret !== null && $twoFactor->verify($user->two_factor_secret, $data['code']);

        if (! $valid && ! $twoFactor->consumeRecoveryCode($user, $data['code'])) {
            return back()->withErrors(['code' => 'Kode tidak valid. Gunakan kode 6 digit atau kode pemulihan.']);
        }

        $remember = (bool) $request->session()->get('two_factor_remember', false);

        Auth::login($user, $remember);
        $request->session()->forget(['two_factor_user_id', 'two_factor_remember']);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard', absolute: false));
    }
}
