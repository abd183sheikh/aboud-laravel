<?php

namespace App\Services;

use App\Models\Sale;
use App\Models\SaleReturn;
use App\Models\ReturnItem;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Port of lib/analytics.ts. Revenue is NET of refunds. Days are India time. */
class Analytics
{
    /** Revenue figures are NET of refunds. */
    public static function stats(CarbonImmutable $from, CarbonImmutable $to, ?string $method = null, ?string $type = null): array
    {
        $sales = Sale::query()->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('payment_method', $method))
            ->when($type, fn ($q) => $q->where('sale_type', $type));
        $returns = SaleReturn::query()->where('sale_returns.created_at', '>=', $from)->where('sale_returns.created_at', '<', $to)
            ->when($method || $type, fn ($q) => $q->whereHas('sale', fn ($s) => $s
                ->when($method, fn ($x) => $x->where('payment_method', $method))
                ->when($type, fn ($x) => $x->where('sale_type', $type))));

        $gross = (float) (clone $sales)->sum('total');
        $orders = (clone $sales)->count();
        $byCh = (clone $sales)->selectRaw('channel, SUM(total) t, COUNT(*) c')->groupBy('channel')->get()->keyBy('channel');
        $refunds = (float) (clone $returns)->sum('refund_total');
        $rByCh = (clone $returns)->selectRaw('channel, SUM(refund_total) t')->groupBy('channel')->pluck('t', 'channel');
        $rByMeth = (clone $returns)->selectRaw('refund_method, SUM(refund_total) t')->groupBy('refund_method')->pluck('t', 'refund_method');
        $split = (clone $sales)->selectRaw("COALESCE(SUM(CASE payment_method WHEN 'CASH' THEN total WHEN 'PARTIAL' THEN cash_amount ELSE 0 END),0) cash, COALESCE(SUM(CASE payment_method WHEN 'ONLINE' THEN total WHEN 'PARTIAL' THEN online_amount ELSE 0 END),0) online")->first();
        $units = (int) DB::table('sale_items')->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.created_at', '>=', $from)->where('sales.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('sales.payment_method', $method))
            ->when($type, fn ($q) => $q->where('sales.sale_type', $type))->sum('sale_items.quantity');
        $retUnits = (int) ReturnItem::query()->whereHas('saleReturn', fn ($q) => $q->where('created_at', '>=', $from)->where('created_at', '<', $to))->sum('quantity');
        $retCount = (clone $returns)->count();

        $revenue = $gross - $refunds;
        $units -= $retUnits;
        return [
            'revenue' => $revenue, 'gross' => $gross, 'refunds' => $refunds, 'returns' => $retCount,
            'orders' => $orders, 'units' => $units,
            'aov' => $orders ? $revenue / $orders : 0, 'asp' => $units > 0 ? $revenue / $units : 0,
            'cash' => (float) $split->cash - (float) ($rByMeth['CASH'] ?? 0),
            'online' => (float) $split->online - (float) ($rByMeth['ONLINE'] ?? 0),
            'store' => (float) ($byCh['STORE']->t ?? 0) - (float) ($rByCh['STORE'] ?? 0),
            'web' => (float) ($byCh['WEBSITE']->t ?? 0) - (float) ($rByCh['WEBSITE'] ?? 0),
            'storeOrders' => (int) ($byCh['STORE']->c ?? 0), 'webOrders' => (int) ($byCh['WEBSITE']->c ?? 0),
        ];
    }

    /** Revenue per day, split by channel (India time). */
    public static function daily(CarbonImmutable $from, CarbonImmutable $to, ?string $method = null, ?string $type = null): array
    {
        $rows = Sale::query()->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('payment_method', $method))
            ->when($type, fn ($q) => $q->where('sale_type', $type))
            ->selectRaw('DATE(DATE_ADD(created_at, INTERVAL 330 MINUTE)) d, channel, SUM(total) revenue')
            ->groupBy('d', 'channel')->get();
        $ref = SaleReturn::query()->where('sale_returns.created_at', '>=', $from)->where('sale_returns.created_at', '<', $to)
            ->when($method || $type, fn ($q) => $q->whereHas('sale', fn ($s) => $s
                ->when($method, fn ($x) => $x->where('payment_method', $method))
                ->when($type, fn ($x) => $x->where('sale_type', $type))))
            ->selectRaw('DATE(DATE_ADD(created_at, INTERVAL 330 MINUTE)) d, channel, SUM(refund_total) refund')
            ->groupBy('d', 'channel')->get();

        $out = [];
        $cursor = CarbonImmutable::parse($from)->setTimezone('Asia/Kolkata')->startOfDay();
        $end = CarbonImmutable::parse($to)->setTimezone('Asia/Kolkata');
        for (; $cursor->lt($end); $cursor = $cursor->addDay()) {
            $key = $cursor->format('Y-m-d');
            $pick = fn (string $c) => (float) $rows->where('d', $key)->where('channel', $c)->sum('revenue')
                - (float) $ref->where('d', $key)->where('channel', $c)->sum('refund');
            $store = $pick('STORE');
            $web = $pick('WEBSITE');
            $out[] = ['date' => $cursor->format('j M'), 'Store' => $store, 'Website' => $web, 'Revenue' => $store + $web];
        }
        return $out;
    }

    /** Top 10 products by quantity or revenue, net of returns. */
    public static function top(CarbonImmutable $from, CarbonImmutable $to, string $by = 'revenue', ?string $method = null, ?string $type = null): array
    {
        $sold = DB::table('sale_items as si')->join('sales as s', 's.id', '=', 'si.sale_id')
            ->where('s.created_at', '>=', $from)->where('s.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->when($type, fn ($q) => $q->where('s.sale_type', $type))
            ->selectRaw('si.product_id id, si.product_name name, si.brand_name brand, si.size, SUM(si.quantity) units, SUM(si.quantity*si.unit_price) revenue')
            ->groupBy('si.product_id', 'si.product_name', 'si.brand_name', 'si.size');
        $back = DB::table('return_items as ri')->join('sale_returns as r', 'r.id', '=', 'ri.sale_return_id')
            ->join('sales as s', 's.id', '=', 'r.sale_id')
            ->where('r.created_at', '>=', $from)->where('r.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->when($type, fn ($q) => $q->where('s.sale_type', $type))
            ->selectRaw('ri.product_id id, ri.product_name name, ri.brand_name brand, ri.size, -SUM(ri.quantity) units, -SUM(ri.refund_amount) revenue')
            ->groupBy('ri.product_id', 'ri.product_name', 'ri.brand_name', 'ri.size');
        $all = DB::query()->fromSub($sold->unionAll($back), 'x')
            ->leftJoin('products as p', 'p.id', '=', 'x.id')
            ->selectRaw('x.id, x.name, x.brand, x.size, SUM(x.units) units, SUM(x.revenue) revenue, COALESCE(p.stock,0) stock')
            ->groupBy('x.id', 'x.name', 'x.brand', 'x.size', 'p.stock')
            ->havingRaw('SUM(x.units) > 0');
        $all = $by === 'qty' ? $all->orderByDesc('units')->orderByDesc('revenue') : $all->orderByDesc('revenue')->orderByDesc('units');
        return $all->limit(10)->get()->map(fn ($r) => [
            'id' => $r->id, 'name' => $r->name, 'brand' => $r->brand, 'size' => $r->size,
            'units' => (int) $r->units, 'revenue' => (float) $r->revenue, 'stock' => (int) $r->stock,
        ])->all();
    }

    /** Revenue per calendar month (India time), oldest first. */
    public static function monthly(CarbonImmutable $from): array
    {
        return DB::table('sales')->where('created_at', '>=', $from)
            ->groupBy('m')->orderBy('f')
            ->selectRaw("DATE_FORMAT(DATE_ADD(created_at, INTERVAL 330 MINUTE),'%b %Y') m, SUM(total) revenue, MIN(created_at) f")
            ->get()->map(fn ($r) => ['month' => $r->m, 'Revenue' => (float) $r->revenue])->values()->all();
    }
}
