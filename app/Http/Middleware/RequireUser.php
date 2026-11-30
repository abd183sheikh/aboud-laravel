<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/** Equivalent of requireUser(): signed in, active, and past the forced password change. */
class RequireUser
{
    public function handle(Request $request, Closure $next)
    {
        $u = Auth::user();
        if (! $u || ! $u->active) {
            Auth::logout();
            return redirect('/login');
        }
        if ($u->mustChangePassword && ! $request->routeIs('change-password*')) {
            return redirect('/change-password');
        }
        return $next($request);
    }
}
