<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Same headers and CSP as the Next.js next.config.js. */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next)
    {
        $dev = app()->environment('local');
        $csp = implode('; ', [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'".($dev ? " 'unsafe-eval'" : ''),
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: blob:",
            "connect-src 'self'".($dev ? ' ws: http://localhost:5173' : ''),
            "frame-ancestors 'none'",
            "form-action 'self'",
            "base-uri 'self'",
        ]);
        $response = $next($request);
        $response->headers->set('Content-Security-Policy', $csp);
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        if (! $dev) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }
        $response->headers->remove('X-Powered-By');
        return $response;
    }
}
