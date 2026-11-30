<?php

namespace App\Http\Controllers;

use App\Models\SaleReturn;
use App\Models\Settings;
use Inertia\Inertia;

class ReturnSlipController extends Controller
{
    public function show(SaleReturn $saleReturn)
    {
        $u = request()->user();
        abort_if($u->role !== 'OWNER' && $saleReturn->user_id !== $u->id, 404);
        $saleReturn->load(['items', 'sale', 'user']);
        return Inertia::render('ReturnSlip', [
            'ret' => [
                'id' => $saleReturn->id, 'returnNo' => $saleReturn->id, 'saleId' => $saleReturn->sale_id,
                'receiptNo' => $saleReturn->sale->id, 'refundMethod' => $saleReturn->refund_method,
                'refundTotal' => (float) $saleReturn->refund_total, 'reason' => $saleReturn->reason,
                'userName' => $saleReturn->user->name,
                'createdAt' => $saleReturn->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                'items' => $saleReturn->items->map(fn ($i) => [
                    'id' => $i->id, 'productName' => $i->product_name, 'size' => $i->size, 'quantity' => $i->quantity,
                    'refundAmount' => (float) $i->refund_amount, 'restocked' => (bool) $i->restocked, 'condition' => $i->condition,
                ])->values(),
            ],
            'currency' => Settings::current()->currency,
        ]);
    }
}
