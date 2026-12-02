<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Settings;
use App\Models\StockMovement;
use App\Support\StockForm;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/inventory and (owner)/inventory/add. */
class InventoryController extends Controller
{
    private const PER = 20;

    public function index(Request $r)
    {
        $page = max(1, (int) $r->query('page', 1));
        $q = Product::with('brand')->where('status', 'ACTIVE');
        if ($r->query('status') === 'low') { $q->whereRaw('stock > 0 AND stock <= low_stock_threshold'); }
        if ($r->query('status') === 'out') { $q->where('stock', 0); }
        if ($r->query('brand')) { $q->where('brand_id', $r->query('brand')); }
        if ($r->query('size')) { $q->where('size', $r->query('size')); }
        if ($s = $r->query('q')) { $q->where(fn ($y) => $y->where('name', 'like', "%{$s}%")->orWhere('sku', 'like', "%{$s}%")); }
        if (($min = $r->query('min')) !== null && $min !== '') { $q->where('selling_price', '>=', (float) $min); }
        if (($max = $r->query('max')) !== null && $max !== '') { $q->where('selling_price', '<=', (float) $max); }

        $total = (clone $q)->count();
        $filteredCost = (clone $q)->get()->reject(fn ($p) => Product::isDecantSize($p->size))->sum(fn ($p) => $p->stock * (float) $p->cost_price);
        $items = (clone $q)->orderBy('stock')->skip(($page - 1) * self::PER)->take(self::PER)->get()->map(fn ($p) => [
            'id' => $p->id, 'name' => $p->name, 'brand' => $p->brand->name, 'size' => $p->size, 'sku' => $p->sku,
            'cost' => (float) $p->cost_price, 'decant' => Product::isDecantSize($p->size), 'price' => (float) $p->selling_price, 'stock' => $p->stock, 'low' => $p->low_stock_threshold,
        ])->values();

        $byBrand = Brand::where('status', 'ACTIVE')->with(['products' => fn ($x) => $x->where('status', 'ACTIVE')])->get()->map(function ($b) {
            [$decants, $full] = $b->products->partition(fn ($p) => Product::isDecantSize($p->size));
            return [
                'id' => $b->id, 'name' => $b->name,
                'products' => $full->count(), 'bottles' => (int) $full->sum('stock'),               // full bottles only
                'decantProducts' => $decants->count(), 'decants' => (int) $decants->sum('stock'),    // 10ml decants, kept apart
                'cost' => $full->sum(fn ($p) => $p->stock * (float) $p->cost_price),                 // inventory cost: full bottles only
            ];
        })->sortByDesc('cost')->values();

        $settings = Settings::current();
        return Inertia::render('Inventory/Index', [
            'items' => $items, 'total' => $total, 'page' => $page, 'per' => self::PER, 'filteredCost' => $filteredCost,
            'filters' => $r->query(),
            'brands' => Brand::orderBy('name')->get(['id', 'name']),
            'sizes' => Product::distinct()->orderBy('size')->pluck('size'),
            'byBrand' => $byBrand,
            'totalCost' => $byBrand->sum('cost'), 'totalBottles' => $byBrand->sum('bottles'), 'totalProducts' => $byBrand->sum('products'),
            'totalDecants' => $byBrand->sum('decants'), 'totalDecantProducts' => $byBrand->sum('decantProducts'),
            'selectedBrand' => $r->query('brand'),
            'moves' => StockMovement::with(['product', 'user'])->latest()->take(20)->get()->map(fn ($m) => [
                'id' => $m->id, 'when' => $m->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                'product' => "{$m->product->name} {$m->product->size}", 'type' => $m->type, 'quantity' => $m->quantity,
                'before' => $m->previous_stock, 'after' => $m->new_stock, 'user' => $m->user->name, 'note' => $m->note ?? $m->supplier ?? '',
            ])->values(),
            'settings' => [
                'salesCanAddInventory' => (bool) $settings->sales_can_add_inventory,
                'expiresAt' => $settings->sales_inventory_expires_at?->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
            ],
            'done' => $r->query('done'),
        ]);
    }

    public function add()
    {
        return Inertia::render('Inventory/Add', StockForm::data());
    }
}
