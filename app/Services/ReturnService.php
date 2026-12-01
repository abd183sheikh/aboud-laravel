<?php

namespace App\Services;

use App\Models\Sale;
use App\Models\SaleReturn;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Port of app/actions/returns.ts. Sealed bottles go back to stock; opened/damaged are refunded but never restocked. All-or-nothing. */
class ReturnService
{
    /** @param array{saleId:int,token:string,refundMethod:string,reason:string,items:array} $d */
    public static function record(User $u, array $d): SaleReturn
    {
        return DB::transaction(function () use ($u, $d) {
            $sale = Sale::with('items')->lockForUpdate()->find($d['saleId']); // one return at a time per sale
            if (! $sale) {
                throw new \DomainException('Sale not found.');
            }
            $prior = DB::table('return_items')->join('sale_returns', 'sale_returns.id', '=', 'return_items.sale_return_id')
                ->where('sale_returns.sale_id', $sale->id)
                ->groupBy('return_items.sale_item_id')
                ->selectRaw('return_items.sale_item_id, SUM(return_items.quantity) qty')
                ->pluck('qty', 'sale_item_id');

            $sum = 0;
            foreach ($d['items'] as $i) {
                $sum += $i['refundAmount'];
            }
            $r = SaleReturn::create([
                'token' => $d['token'], 'sale_id' => $sale->id, 'channel' => $sale->channel,
                'refund_method' => $d['refundMethod'], 'refund_total' => SalesService::cents($sum),
                'reason' => $d['reason'] ?? '', 'user_id' => $u->id,
            ]);

            foreach ($d['items'] as $i) {
                $si = $sale->items->firstWhere('id', $i['saleItemId']);
                if (! $si) {
                    throw new \DomainException('An item does not belong to this sale.');
                }
                $left = $si->quantity - (int) ($prior[$si->id] ?? 0);
                if ($i['quantity'] > $left) {
                    throw new \DomainException("Only {$left} of {$si->product_name} {$si->size} can still be returned.");
                }
                if ($i['refundAmount'] > SalesService::cents($i['quantity'] * (float) $si->unit_price)) {
                    throw new \DomainException("The refund for {$si->product_name} cannot be more than the price paid.");
                }
                $tracked = $si->product_id !== null; // attar lines have no product: refund only
                if ($tracked && $i['condition'] === 'NO_STOCK') {
                    throw new \DomainException('Choose the condition of the bottle.');
                }
                $condition = $tracked ? $i['condition'] : 'NO_STOCK';
                $restock = $tracked && $condition === 'SEALED';

                $r->items()->create([
                    'sale_item_id' => $si->id, 'product_id' => $si->product_id, 'quantity' => $i['quantity'],
                    'refund_amount' => $i['refundAmount'], 'condition' => $condition, 'restocked' => $restock,
                    'product_name' => $si->product_name, 'brand_name' => $si->brand_name, 'size' => $si->size,
                ]);
                if ($restock) {
                    Inventory::applyMovement(['productId' => $si->product_id, 'userId' => $u->id, 'type' => 'RETURN', 'delta' => $i['quantity'], 'note' => "Return #{$r->id} of sale #{$sale->id}"]);
                }
            }
            Audit::log('RETURN_RECORDED', $u->id, 'SaleReturn', (string) $r->id, ['sale' => $sale->id, 'refundMethod' => $d['refundMethod']]);
            return $r;
        });
    }
}
