<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Equivalent of requireRole(): wrong role is sent to their own home page. */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        $u = $request->user();
        if ($u->role !== $role) {
            return redirect($u->role === 'OWNER' ? '/dashboard' : '/new-sale');
        }
        return $next($request);
    }
}
