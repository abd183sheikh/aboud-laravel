<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Settings;
use App\Services\Audit;
use App\Services\Inventory;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

/** Port of app/actions/catalog.ts and the Brands, Products, Inventory and Stock pages. */
class CatalogController extends Controller
{
    private const PER = 20;

    private function ownerOnly(Request $r): void
    {
        abort_unless($r->user()->role === 'OWNER', 403);
    }

    /** Owner or salesperson with the switch on. */
    private function creatorOnly(Request $r): void
    {
        abort_if($r->user()->role !== 'OWNER' && ! Inventory::salesCanAddStock(), 403);
    }

    // ----- Brands -----
    public function createBrand(Request $request)
    {
        $this->creatorOnly($request);
        $d = $request->validate(['name' => 'required|string|max:80', 'description' => 'nullable|string|max:500']);
        try {
            $b = Brand::create(['name' => trim($d['name']), 'description' => $d['description'] ?? null]);
        } catch (UniqueConstraintViolationException) {
            return back()->withErrors(['name' => 'That brand already exists.']);
        }
        Audit::log('BRAND_CREATED', $request->user()->id, 'Brand', (string) $b->id, ['name' => $b->name]);
        return back()->with('ok', 'Brand added.');
    }

    public function updateBrand(Request $request, Brand $brand)
    {
        $this->ownerOnly($request);
        $d = $request->validate(['name' => 'required|string|max:80', 'description' => 'nullable|string|max:500']);
        try {
            $brand->update(['name' => trim($d['name']), 'description' => $d['description'] ?? null]);
        } catch (UniqueConstraintViolationException) {
            return back()->withErrors(['name' => 'That brand already exists.']);
        }
        Audit::log('BRAND_UPDATED', $request->user()->id, 'Brand', (string) $brand->id);
        return back()->with('ok', 'Saved.');
    }

    public function toggleBrand(Request $request, Brand $brand)
    {
        $this->ownerOnly($request);
        $brand->update(['status' => $brand->status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE']);
        Audit::log('BRAND_STATUS_CHANGED', $request->user()->id, 'Brand', (string) $brand->id);
        return back();
    }

    // ----- Products -----
    private function productRules(): array
    {
        return [
            'brandId' => 'required|integer', 'sku' => 'required|string|max:40', 'name' => 'required|string|max:120',
            'size' => 'required|string|max:20', 'costPrice' => 'required|numeric|gt:0|max:9999999',
            'sellingPrice' => 'required|numeric|gt:0|max:9999999', 'lowStockThreshold' => 'nullable|integer|min:0|max:1000',
            'description' => 'nullable|string|max:1000',
        ];
    }

    public function createProduct(Request $request)
    {
        $this->creatorOnly($request);
        $d = $request->validate($this->productRules() + ['openingStock' => 'nullable|integer|min:0|max:100000']);
        $opening = (int) ($d['openingStock'] ?? 0);
        try {
            DB::transaction(function () use ($d, $opening, $request) {
                $p = Product::create([
                    'brand_id' => $d['brandId'], 'sku' => $d['sku'], 'name' => $d['name'], 'size' => $d['size'],
                    'cost_price' => $d['costPrice'], 'selling_price' => $d['sellingPrice'],
                    'low_stock_threshold' => $d['lowStockThreshold'] ?? 5, 'description' => $d['description'] ?? null,
                ]);
                if ($opening > 0) {
                    Inventory::applyMovement(['productId' => $p->id, 'userId' => $request->user()->id, 'type' => 'OPENING_STOCK', 'delta' => $opening, 'note' => 'Opening stock']);
                }
                Audit::log('PRODUCT_CREATED', $request->user()->id, 'Product', (string) $p->id, ['sku' => $p->sku]);
            });
        } catch (UniqueConstraintViolationException) {
            return back()->withErrors(['sku' => 'That SKU is already used.']);
        }
        return back()->with('ok', 'Product added.');
    }

    public function updateProduct(Request $request, Product $product)
    {
        $this->ownerOnly($request);
        // `stock` / `stockWas` are sent only by the products-list inline edit, and only when the owner changed the stock box.
        $d = $request->validate($this->productRules() + ['stock' => 'nullable|integer|min:0|max:100000', 'stockWas' => 'nullable|integer|min:0']);
        try {
            $newStock = DB::transaction(function () use ($d, $product, $request) {
                $product->update([
                    'brand_id' => $d['brandId'], 'sku' => $d['sku'], 'name' => $d['name'], 'size' => $d['size'],
                    'cost_price' => $d['costPrice'], 'selling_price' => $d['sellingPrice'],
                    'low_stock_threshold' => $d['lowStockThreshold'] ?? $product->low_stock_threshold, 'description' => $d['description'] ?? null,
                ]);
                $next = null;
                if (array_key_exists('stock', $d) && $d['stock'] !== null) {
                    $current = (int) Product::query()->lockForUpdate()->find($product->id)->stock;
                    // A sale or delivery landed while the row was open: don't overwrite it silently.
                    if (isset($d['stockWas']) && $current !== (int) $d['stockWas']) {
                        throw new \RuntimeException("Stock changed to {$current} while you were editing. Reload the page and try again.");
                    }
                    if ((int) $d['stock'] !== $current) {
                        $next = Inventory::applyMovement(['productId' => $product->id, 'userId' => $request->user()->id, 'type' => 'ADJUSTMENT', 'setTo' => (int) $d['stock'], 'note' => 'Stock edited from the products list']);
                    }
                }
                Inventory::syncAlert($product->id);
                return $next;
            });
        } catch (UniqueConstraintViolationException) {
            return back()->withErrors(['sku' => 'That SKU is already used.']);
        } catch (\RuntimeException $e) {
            return back()->withErrors(['stock' => $e->getMessage()]);
        }
        Audit::log('PRODUCT_UPDATED', $request->user()->id, 'Product', (string) $product->id);
        if ($newStock !== null) {
            Audit::log('INVENTORY_ADJUSTED', $request->user()->id, 'Product', (string) $product->id, ['to' => $newStock, 'type' => 'ADJUSTMENT', 'via' => 'product edit']);
        }
        return back()->with('ok', 'Saved.');
    }

    public function toggleProduct(Request $request, Product $product)
    {
        $this->ownerOnly($request);
        $product->update(['status' => $product->status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE']);
        Inventory::syncAlert($product->id);
        Audit::log('PRODUCT_STATUS_CHANGED', $request->user()->id, 'Product', (string) $product->id);
        return back();
    }

    // ----- Stock -----
    public function addStock(Request $request)
    {
        $u = $request->user();
        if ($u->role === 'SALESPERSON' && ! Inventory::salesCanAddStock()) {
            return back()->withErrors(['productId' => 'Adding stock is turned off for your account.']);
        }
        $d = $request->validate([
            'productId' => 'required|integer', 'token' => 'required|string|min:8|max:64',
            'quantity' => 'required|integer|min:1|max:100000', 'unitCost' => 'required|numeric|gt:0|max:9999999',
            'supplier' => 'nullable|string|max:120', 'note' => 'nullable|string|max:500',
        ]);
        $prod = Product::find($d['productId']);
        if (! $prod || $prod->status !== 'ACTIVE') {
            return back()->withErrors(['productId' => 'Product not found or archived.']);
        }
        try {
            DB::transaction(function () use ($prod, $d, $u) {
                Product::query()->whereKey($prod->id)->lockForUpdate()->first(); // serialise same-product requests
                if (\App\Models\StockMovement::where('reference', $d['token'])->where('user_id', $u->id)->exists()) {
                    throw new \DomainException('DUPLICATE');
                }
                Inventory::applyMovement(['productId' => $prod->id, 'userId' => $u->id, 'type' => 'STOCK_IN', 'delta' => $d['quantity'],
                    'unitCost' => $d['unitCost'], 'supplier' => $d['supplier'] ?? null, 'note' => $d['note'] ?? null, 'reference' => $d['token']]);
            });
            Audit::log('INVENTORY_ADDED', $u->id, 'Product', (string) $prod->id, ['qty' => $d['quantity'], 'by' => $u->role]);
        } catch (\DomainException $e) {
            if ($e->getMessage() !== 'DUPLICATE') {
                return back()->withErrors(['productId' => $e->getMessage()]);
            }
        }
        return redirect($u->role === 'OWNER' ? '/inventory?done=stock' : '/new-sale?done=stock');
    }

    public function adjustStock(Request $request)
    {
        $this->ownerOnly($request);
        $d = $request->validate([
            'productId' => 'required|integer', 'counted' => 'required|integer|min:0|max:100000',
            'type' => 'required|in:ADJUSTMENT,DAMAGE', 'note' => 'required|string|min:3|max:500',
        ], ['note.min' => 'Add a short reason.']);
        try {
            $next = DB::transaction(fn () => Inventory::applyMovement(['productId' => $d['productId'], 'userId' => $request->user()->id, 'type' => $d['type'], 'setTo' => $d['counted'], 'note' => $d['note']]));
        } catch (\RuntimeException $e) {
            return back()->withErrors(['productId' => $e->getMessage()]);
        }
        Audit::log('INVENTORY_ADJUSTED', $request->user()->id, 'Product', (string) $d['productId'], ['to' => $next, 'type' => $d['type']]);
        return back()->with('ok', "Stock set to {$next}.");
    }

    /** One click: a full bottle was opened for 10ml decants, so take one off the stock. Recorded as a stock movement; no sales or profit figure is touched. */
    public function useBottle(Request $request)
    {
        $this->ownerOnly($request);
        $d = $request->validate(['productId' => 'required|integer', 'token' => 'required|string|min:8|max:64']);
        $u = $request->user();
        try {
            $done = DB::transaction(function () use ($d, $u) {
                $p = Product::lockForUpdate()->find($d['productId']);
                if (! $p || $p->status !== 'ACTIVE') {
                    throw new \RuntimeException('Product not found or archived.');
                }
                if (Product::isDecantSize($p->size)) {
                    throw new \RuntimeException('That is a 10ml decant. Use this button on the full bottle instead.');
                }
                if (\App\Models\StockMovement::where('reference', $d['token'])->exists()) {
                    return null; // the same click arrived twice: already done
                }
                $next = Inventory::applyMovement(['productId' => $p->id, 'userId' => $u->id, 'type' => 'ADJUSTMENT', 'delta' => -1, 'note' => 'Bottle used for 10ml decants', 'reference' => $d['token']]);
                return [$p->name, $next];
            });
        } catch (\RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }
        if ($done) {
            Audit::log('BOTTLE_USED_FOR_DECANTS', $u->id, 'Product', (string) $d['productId'], ['to' => $done[1]]);
            return back()->with('ok', "One bottle of {$done[0]} removed. {$done[1]} left.");
        }
        return back();
    }

    public function setSalesPermission(Request $request)
    {
        $this->ownerOnly($request);
        $on = $request->boolean('enabled');
        $h = (int) $request->input('hours', 0);
        $exp = $on && $h > 0 ? now()->addHours($h) : null;
        Settings::current()->update(['sales_can_add_inventory' => $on, 'sales_inventory_expires_at' => $exp]);
        Audit::log($on ? 'PERMISSION_ENABLED' : 'PERMISSION_DISABLED', $request->user()->id, 'Settings', '1', ['hours' => $h ?: null]);
        return back();
    }
}
