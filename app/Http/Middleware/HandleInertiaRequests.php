<?php

namespace App\Http\Middleware;

use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function share(Request $request): array
    {
        $u = $request->user();
        return array_merge(parent::share($request), [
            'auth' => $u ? [
                'user' => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role, 'mustChangePassword' => (bool) $u->must_change_password],
            ] : null,
            'canAdd' => fn () => $u?->role === 'SALESPERSON' && \App\Services\Inventory::salesCanAddStock(),
            // Stock alerts for the bell. Lazy, so pages that don't render the bell don't query for it.
            'alerts' => fn () => $u && ! $u->must_change_password ? $this->alerts() : null,
            'flash' => [
                'ok' => fn () => $request->session()->get('ok'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ]);
    }

    private function alerts(): array
    {
        $q = Notification::where('resolved', false);
        return [
            'count' => (clone $q)->count(),
            'items' => (clone $q)->orderByRaw("kind = 'OUT' desc")->orderByDesc('created_at')->limit(8)->get(['id', 'kind', 'message', 'product_id'])
                ->map(fn ($n) => ['id' => (string) $n->id, 'kind' => $n->kind, 'message' => $n->message, 'productId' => (string) $n->product_id])->values(),
        ];
    }
}
