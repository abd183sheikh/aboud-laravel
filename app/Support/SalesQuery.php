<?php

namespace App\Support;

use App\Models\Sale;
use Illuminate\Database\Eloquent\Builder;

/** Port of lib/salesFilters.ts: one definition of "the filtered sales", shared by the Sales page and the PDF. */
class SalesQuery
{
    public static function build(array $s, object $r): Builder
    {
        $q = Sale::query()->where('created_at', '>=', $r->from)->where('created_at', '<', $r->to);
        if (in_array($s['channel'] ?? '', ['STORE', 'WEBSITE'], true)) { $q->where('channel', $s['channel']); }
        if (! empty($s['user'])) { $q->where('user_id', $s['user']); }
        if (in_array($s['type'] ?? '', ['ATTAR', 'PERFUME'], true)) { $q->where('sale_type', $s['type']); }
        if (in_array($s['pay'] ?? '', ['CASH', 'ONLINE', 'PARTIAL'], true)) { $q->where('payment_method', $s['pay']); }
        if (! empty($s['q']) || ! empty($s['brand'])) {
            $q->whereHas('items', function ($i) use ($s) {
                if (! empty($s['q'])) { $i->where('product_name', 'like', '%'.$s['q'].'%'); }
                if (! empty($s['brand'])) { $i->where('brand_name', $s['brand']); }
            });
        }
        return $q;
    }
}
