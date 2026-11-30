<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Settings;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/products and (owner)/products/[id]. */
class ProductController extends Controller
{
    private const PER = 20;

    public function index(Request $r)
    {
        $brands = Brand::where('status', 'ACTIVE')->orderBy('name')->get(['id', 'name']);
        $defaultLow = Settings::current()->default_low_stock;

        if ($r->query('view') === 'brands') {
            $q = trim((string) $r->query('q', ''));
            $rows = Brand::withCount('products')->when($q !== '', fn ($x) => $x->where('name', 'like', "%{$q}%"))
                ->orderBy('name')->get()->map(fn ($b) => [
                    'id' => $b->id, 'name' => $b->name, 'description' => $b->description, 'status' => $b->status, 'products' => $b->products_count,
                ])->values();
            return Inertia::render('Products/Index', ['view' => 'brands', 'brands' => $brands, 'brandRows' => $rows, 'q' => $q, 'defaultLowStock' => $defaultLow]);
        }

        $page = max(1, (int) $r->query('page', 1));
        $query = Product::with('brand')
            ->where('status', $r->query('status') === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE')
            ->when($r->query('q'), fn ($x, $q) => $x->where(fn ($y) => $y->where('name', 'like', "%{$q}%")->orWhere('sku', 'like', "%{$q}%")))
            ->when($r->query('brand'), fn ($x, $b) => $x->where('brand_id', $b));
        $total = (clone $query)->count();
        $items = (clone $query)->orderBy('name')->skip(($page - 1) * self::PER)->take(self::PER)->get()->map(fn ($p) => [
            'id' => $p->id, 'name' => $p->name, 'brandId' => $p->brand_id, 'brandName' => $p->brand->name, 'size' => $p->size,
            'sku' => $p->sku, 'cost' => (float) $p->cost_price, 'price' => (float) $p->selling_price, 'stock' => $p->stock,
            'low' => $p->low_stock_threshold, 'status' => $p->status,
        ])->values();

        return Inertia::render('Products/Index', [
            'view' => 'perfumes', 'brands' => $brands, 'products' => $items, 'total' => $total, 'page' => $page, 'per' => self::PER,
            'filters' => ['q' => $r->query('q', ''), 'brand' => $r->query('brand', ''), 'status' => $r->query('status', '')],
            'defaultLowStock' => $defaultLow,
        ]);
    }

    public function edit(Product $product)
    {
        return Inertia::render('Products/Edit', [
            'product' => [
                'id' => $product->id, 'brandId' => $product->brand_id, 'sku' => $product->sku, 'name' => $product->name, 'size' => $product->size,
                'costPrice' => (float) $product->cost_price, 'sellingPrice' => (float) $product->selling_price,
                'lowStockThreshold' => $product->low_stock_threshold, 'description' => $product->description ?? '', 'stock' => $product->stock,
            ],
            'brands' => Brand::orderBy('name')->get(['id', 'name']),
        ]);
    }
}
