<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Audit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/** Port of app/actions/auth.ts. Same lockout rules: 5 failures per user or 20 per IP in 15 minutes. */
class AuthController extends Controller
{
    private const MAX_FAILS = 5, WINDOW_MIN = 15, MAX_IP_FAILS = 20;

    public function loginForm(Request $request): Response|RedirectResponse
    {
        if (Auth::check()) {
            return redirect('/');
        }
        return Inertia::render('Login');
    }

    public function login(Request $request): RedirectResponse
    {
        $data = $request->validate(['username' => 'required|string|max:60', 'password' => 'required|string|max:200'], [
            'username.required' => 'Enter your username and password.', 'password.required' => 'Enter your username and password.',
        ]);
        $username = strtolower(trim($data['username']));
        $ip = $request->ip();
        $since = now()->subMinutes(self::WINDOW_MIN);

        $fails = \App\Models\AuditLog::where('action', 'LOGIN_FAILED')->where('entity_id', $username)->where('created_at', '>', $since)->count();
        $ipFails = \App\Models\AuditLog::where('action', 'LOGIN_FAILED')->where('created_at', '>', $since)
            ->whereJsonContains('metadata->ip', $ip)->count();
        if ($fails >= self::MAX_FAILS || $ipFails >= self::MAX_IP_FAILS) {
            return back()->withErrors(['username' => 'Too many attempts. Try again in 15 minutes.']);
        }

        $user = User::where('username', $username)->first();
        $ok = $user && $user->active && Hash::check($data['password'], $user->password);
        if (! $ok) {
            Audit::log('LOGIN_FAILED', $user?->id, 'User', $username, ['ip' => $ip]);
            return back()->withErrors(['username' => 'Incorrect username or password.']);
        }

        $request->session()->regenerate();
        Auth::login($user);
        Audit::log('LOGIN', $user->id, 'User', (string) $user->id);

        return redirect($user->must_change_password ? '/change-password' : ($user->role === 'OWNER' ? '/dashboard' : '/new-sale'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect('/login');
    }

    public function changePasswordForm(): Response|RedirectResponse
    {
        $u = Auth::user();
        if (! $u) {
            return redirect('/login');
        }
        return Inertia::render('ChangePassword');
    }

    public function changePassword(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user->role !== 'OWNER' && ! $user->must_change_password) {
            return back()->withErrors(['current' => 'Only the owner can change your password.']);
        }
        $data = $request->validate([
            'current' => 'required|string',
            'next' => ['required', 'string', 'min:10', 'max:100'],
            'confirm' => 'required|string',
        ], ['next.min' => 'Use at least 10 characters.']);
        if ($data['next'] !== $data['confirm']) {
            return back()->withErrors(['confirm' => 'Passwords do not match.']);
        }
        if (! Hash::check($data['current'], $user->password)) {
            return back()->withErrors(['current' => 'Current password is incorrect.']);
        }
        if ($data['current'] === $data['next']) {
            return back()->withErrors(['next' => 'Choose a different password.']);
        }
        $user->update(['password' => $data['next'], 'must_change_password' => false]); // 'hashed' cast hashes it
        Audit::log('PASSWORD_CHANGED', $user->id, 'User', (string) $user->id);
        return redirect($user->role === 'OWNER' ? '/dashboard' : '/new-sale');
    }
}
