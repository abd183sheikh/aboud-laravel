<?php

namespace App\Support;

use App\Models\Brand;
use App\Models\Product;

/** Port of lib/catalog.ts stockFormData(): the brand and product lists for the Add stock forms (owner and salesperson). */
class StockForm
{
    public static function data(): array
    {
        $brands = Brand::where('status', 'ACTIVE')->orderBy('name')->get(['id', 'name']);
        $products = Product::where('status', 'ACTIVE')->orderBy('name')->get()->map(fn ($p) => [
            'id' => $p->id,
            'brandId' => $p->brand_id,
            'label' => "{$p->name} · {$p->size} · {$p->sku}",
            'stock' => (int) $p->stock,
        ])->values();

        return ['brands' => $brands, 'products' => $products];
    }
}
