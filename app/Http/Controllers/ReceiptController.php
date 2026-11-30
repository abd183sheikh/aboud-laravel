<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\Settings;
use Inertia\Inertia;

class ReceiptController extends Controller
{
    public function show(Sale $sale)
    {
        $u = request()->user();
        // A salesperson can only open receipts they recorded.
        abort_if($u->role !== 'OWNER' && $sale->user_id !== $u->id, 404);
        $sale->load(['items', 'user', 'saleReturns']);
        return Inertia::render('Receipt', [
            'sale' => $this->present($sale),
            'currency' => Settings::current()->currency,
        ]);
    }

    public static function present(Sale $s): array
    {
        return [
            'id' => $s->id, 'receiptNo' => $s->id, 'saleType' => $s->sale_type, 'channel' => $s->channel,
            'total' => (float) $s->total, 'paymentMethod' => $s->payment_method,
            'cashAmount' => (float) $s->cash_amount, 'onlineAmount' => (float) $s->online_amount,
            'customerName' => $s->customer_name, 'note' => $s->note, 'externalOrderId' => $s->external_order_id,
            'userName' => $s->user->name, 'createdAt' => $s->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
            'returned' => (float) $s->saleReturns->sum('refund_total'),
            'items' => $s->items->map(fn ($i) => [
                'id' => $i->id, 'productName' => $i->product_name, 'brandName' => $i->brand_name, 'size' => $i->size,
                'quantity' => $i->quantity, 'unitPrice' => (float) $i->unit_price,
            ])->values(),
        ];
    }
}
