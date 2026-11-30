<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\JsonResponse;

/** Port of app/api/notifications/route.ts. Owner and salesperson both see stock alerts. */
class NotificationsApiController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $q = Notification::where('resolved', false);
        $items = (clone $q)->orderByRaw("kind = 'OUT' desc")->orderByDesc('created_at')->limit(8)->get(['id', 'kind', 'message', 'product_id']);
        return response()->json(['count' => (clone $q)->count(), 'items' => $items->map(fn ($n) => [
            'id' => (string) $n->id, 'kind' => $n->kind, 'message' => $n->message, 'productId' => (string) $n->product_id,
        ])->values()])->header('Cache-Control', 'no-store');
    }
}
