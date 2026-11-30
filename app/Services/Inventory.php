<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\Product;
use App\Models\Settings;
use App\Models\StockMovement;

/** Port of lib/inventory.ts and lib/alerts.ts. The only way stock changes. Call inside DB::transaction. */
class Inventory
{
    /**
     * @param array{productId:int,userId:int,type:string,delta?:int,setTo?:int,unitCost?:float,supplier?:?string,note?:?string,reference?:?string} $a
     */
    public static function applyMovement(array $a): int
    {
        $row = Product::query()->lockForUpdate()->find($a['productId']);
        if (! $row) {
            throw new \RuntimeException('Product not found.');
        }
        $previous = (int) $row->stock; // read before the update, so the history records the real before/after
        $next = $a['setTo'] ?? $previous + ($a['delta'] ?? 0);
        if ($next < 0) {
            throw new \RuntimeException('Stock cannot go below zero.');
        }
        $data = ['stock' => $next];
        if ($a['type'] === 'STOCK_IN' && ! empty($a['unitCost'])) {
            $data['cost_price'] = $a['unitCost'];
        }
        $row->update($data);
        self::syncAlert((int) $a['productId']);
        StockMovement::create([
            'product_id' => $a['productId'], 'user_id' => $a['userId'], 'type' => $a['type'],
            'quantity' => $next - $previous, 'previous_stock' => $previous, 'new_stock' => $next,
            'unit_cost' => $a['unitCost'] ?? null, 'supplier' => $a['supplier'] ?? null,
            'note' => $a['note'] ?? null, 'reference' => $a['reference'] ?? null,
        ]);
        return $next;
    }

    /** Salesperson may add stock only while the owner's switch is on and not expired. */
    public static function salesCanAddStock(): bool
    {
        $s = Settings::current();
        return (bool) $s->sales_can_add_inventory
            && (! $s->sales_inventory_expires_at || $s->sales_inventory_expires_at->isFuture());
    }

    /** Keeps exactly one open alert per product (LOW or OUT). Safe to call repeatedly. */
    public static function syncAlert(int $productId): void
    {
        $p = Product::find($productId);
        if (! $p) {
            return;
        }
        $want = $p->status !== 'ACTIVE' ? null
            : ($p->stock === 0 ? 'OUT' : ($p->stock <= $p->low_stock_threshold ? 'LOW' : null));

        $stale = Notification::where('product_id', $productId)->where('resolved', false);
        if ($want) {
            $stale->where('kind', '!=', $want);
        }
        $stale->update(['resolved' => true]);

        if (! $want) {
            return;
        }
        $message = $want === 'OUT' ? "{$p->name} {$p->size} is out of stock" : "{$p->name} {$p->size}: only {$p->stock} left";
        $open = Notification::where('product_id', $productId)->where('kind', $want)->where('resolved', false)->first();
        if (! $open) {
            Notification::create(['product_id' => $productId, 'kind' => $want, 'message' => $message, 'created_at' => now()]);
        } elseif ($open->message !== $message) {
            $open->update(['message' => $message]);
        }
    }
}
