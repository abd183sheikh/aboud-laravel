<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Port of app/actions/sales.ts. Prices, totals and names are computed on the server. */
class SalesService
{
    public static function cents(float $n): float
    {
        return round($n * 100) / 100;
    }

    /** Returns [cash, online] for a payment method. */
    public static function split(string $method, float $total, ?float $cash): array
    {
        if ($method === 'CASH') {
            return [$total, 0.0];
        }
        if ($method === 'ONLINE') {
            return [0.0, $total];
        }
        $c = self::cents($cash ?? 0);
        $o = self::cents($total - $c);
        if (! ($c > 0 && $o > 0)) {
            throw new \DomainException('For a partial payment, cash must be more than 0 and less than the total.');
        }
        return [$c, $o];
    }

    /** @param array{channel:string,paymentMethod:string,cashAmount?:?float,note?:?string,customerName?:?string,externalOrderId?:?string,items:array} $d */
    public static function recordSale(User $u, array $d): Sale
    {
        $ext = $d['channel'] === 'WEBSITE' && ! empty($d['externalOrderId']) ? $d['externalOrderId'] : null;
        $items = collect($d['items'])->sortBy('productId')->values()->all(); // fixed lock order avoids deadlocks

        return DB::transaction(function () use ($u, $d, $items, $ext) {
            $prods = Product::with('brand')->whereIn('id', array_column($items, 'productId'))->get()->keyBy('id');
            $total = self::cents(array_sum(array_map(fn ($i) => self::cents($i['quantity'] * $i['unitPrice']), $items)));
            [$cash, $online] = self::split($d['paymentMethod'], $total, $d['cashAmount'] ?? null);

            $sale = Sale::create([
                'channel' => $d['channel'], 'sale_type' => 'PERFUME', 'total' => $total,
                'note' => ($d['note'] ?? null) ?: null, 'customer_name' => ($d['customerName'] ?? null) ?: null,
                'external_order_id' => $ext, 'user_id' => $u->id, 'payment_method' => $d['paymentMethod'],
                'cash_amount' => $cash, 'online_amount' => $online,
            ]);

            foreach ($items as $i) {
                $pr = $prods->get($i['productId']);
                if (! $pr || $pr->status !== 'ACTIVE') {
                    throw new \DomainException('A selected perfume is no longer available.');
                }
                try {
                    Inventory::applyMovement(['productId' => $pr->id, 'userId' => $u->id, 'type' => 'SALE', 'delta' => -$i['quantity'], 'note' => "Sale #{$sale->id}"]);
                } catch (\RuntimeException $e) {
                    throw str_contains($e->getMessage(), 'below zero')
                        ? new \DomainException("Not enough stock for {$pr->name} {$pr->size}.")
                        : $e;
                }
                $sale->items()->create([
                    'product_id' => $pr->id, 'quantity' => $i['quantity'], 'unit_price' => $i['unitPrice'],
                    'default_price' => $pr->selling_price, 'unit_cost' => $pr->cost_price,
                    'product_name' => $pr->name, 'brand_name' => $pr->brand->name, 'size' => $pr->size,
                ]);
            }
            Audit::log('SALE_RECORDED', $u->id, 'Sale', (string) $sale->id, ['receipt' => $sale->id, 'total' => (float) $total, 'channel' => $d['channel'], 'payment' => $d['paymentMethod']]);
            return $sale;
        });
    }

    /** @param array{attarItems:array,channel:string,paymentMethod:string,cashAmount?:?float,customerName?:?string,note?:?string} $d */
    public static function recordAttarSale(User $u, array $d): Sale
    {
        $total = self::cents(array_sum(array_map(fn ($i) => self::cents($i['quantity'] * $i['unitPrice']), $d['attarItems'])));
        [$cash, $online] = self::split($d['paymentMethod'], $total, $d['cashAmount'] ?? null);

        return DB::transaction(function () use ($u, $d, $total, $cash, $online) {
            $sale = Sale::create([
                'sale_type' => 'ATTAR', 'channel' => $d['channel'], 'total' => $total,
                'note' => ($d['note'] ?? null) ?: null, 'customer_name' => ($d['customerName'] ?? null) ?: null, 
                'user_id' => $u->id,
                'payment_method' => $d['paymentMethod'], 'cash_amount' => $cash, 'online_amount' => $online,
            ]);
            foreach ($d['attarItems'] as $i) {
                $sale->items()->create([
                    'product_id' => null, 'quantity' => $i['quantity'], 'unit_price' => $i['unitPrice'], 'default_price' => $i['unitPrice'],
                    'unit_cost' => 0, 'product_name' => $i['attarName'], 'brand_name' => 'Attar', 'size' => $i['size'],
                ]);
            }
            Audit::log('SALE_RECORDED', $u->id, 'Sale', (string) $sale->id, ['receipt' => $sale->id, 'total' => $total, 'channel' => $d['channel'], 'payment' => $d['paymentMethod'], 'type' => 'ATTAR', 'lines' => count($d['attarItems'])]);
            return $sale;
        });
    }
}
