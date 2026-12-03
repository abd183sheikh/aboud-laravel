<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Inertia\Inertia;

/** Port of (owner)/notifications. */
class NotificationController extends Controller
{
    public function __invoke()
    {
        return Inertia::render('Notifications/Index', [
            'stockAlerts' => Notification::with('product.brand')->where('resolved', false)
                ->orderByRaw("kind = 'OUT' desc")->orderByDesc('created_at')->get()->filter(fn ($n) => $n->product)->map(fn ($n) => [
                    'id' => $n->id, 'kind' => $n->kind, 'message' => $n->message, 'productId' => $n->product_id,
                    'brand' => $n->product->brand->name, 'stock' => $n->product->stock, 'threshold' => $n->product->low_stock_threshold,
                    'createdAt' => $n->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                ])->values(),
        ]);
    }
}

