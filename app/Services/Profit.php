<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Port of profit() and dailyProfit() in lib/analytics.ts. Perfumes only: attar has no purchase cost. */
class Profit
{
    /** $decant: null = everything (the original behaviour), true = only 10ml decants, false = only full bottles. Uses the size saved on each sale line. */
    private static function sizeClass($q, ?bool $decant)
    {
        if ($decant === null) {
            return $q;
        }
        return $q->whereRaw("REPLACE(LOWER(si.size), ' ', '') " . ($decant ? '' : 'NOT ') . "IN ('10','10ml')");
    }

    public static function profit(CarbonImmutable $from, CarbonImmutable $to, ?string $method = null, ?bool $decant = null): array
    {
        $sales = DB::table('sale_items as si')->join('sales as s', 's.id', '=', 'si.sale_id')
            ->where('s.sale_type', 'PERFUME')->where('s.created_at', '>=', $from)->where('s.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->tap(fn ($q) => self::sizeClass($q, $decant))
            ->groupBy('s.channel')
            ->selectRaw('s.channel, SUM(si.quantity*si.unit_price) rev, SUM(si.quantity*si.unit_cost) cost')->get();

        $rets = DB::table('return_items as ri')->join('sale_returns as r', 'r.id', '=', 'ri.sale_return_id')
            ->join('sale_items as si', 'si.id', '=', 'ri.sale_item_id')->join('sales as s', 's.id', '=', 'r.sale_id')
            ->where('s.sale_type', 'PERFUME')->where('r.created_at', '>=', $from)->where('r.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->tap(fn ($q) => self::sizeClass($q, $decant))
            ->groupBy('r.channel')
            ->selectRaw('r.channel, SUM(ri.refund_amount) refund, SUM(CASE WHEN ri.restocked THEN ri.quantity*si.unit_cost ELSE 0 END) back')->get();

        $by = ['STORE' => ['revenue' => 0.0, 'cost' => 0.0], 'WEBSITE' => ['revenue' => 0.0, 'cost' => 0.0]];
        foreach ($sales as $r) {
            if (isset($by[$r->channel])) {
                $by[$r->channel]['revenue'] += (float) $r->rev;
                $by[$r->channel]['cost'] += (float) $r->cost;
            }
        }
        foreach ($rets as $r) {
            if (isset($by[$r->channel])) {
                $by[$r->channel]['revenue'] -= (float) $r->refund;
                $by[$r->channel]['cost'] -= (float) $r->back;
            }
        }
        foreach ($by as $k => $c) {
            $by[$k]['profit'] = $c['revenue'] - $c['cost'];
        }

        $totRev = $by['STORE']['revenue'] + $by['WEBSITE']['revenue'];
        $totCost = $by['STORE']['cost'] + $by['WEBSITE']['cost'];
        $totProfit = $by['STORE']['profit'] + $by['WEBSITE']['profit'];
        return [
            'total' => ['revenue' => $totRev, 'cost' => $totCost, 'profit' => $totProfit],
            'store' => $by['STORE'], 'web' => $by['WEBSITE'],
            'margin' => $totRev > 0 ? ($totProfit / $totRev) * 100 : 0,
        ];
    }

    /** Perfume profit for each India-time day, split by channel. */
    public static function daily(CarbonImmutable $from, CarbonImmutable $to, ?string $method = null, ?bool $decant = null): array
    {
        $sales = DB::table('sale_items as si')->join('sales as s', 's.id', '=', 'si.sale_id')
            ->where('s.sale_type', 'PERFUME')->where('s.created_at', '>=', $from)->where('s.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->tap(fn ($q) => self::sizeClass($q, $decant))
            ->groupBy('d', 's.channel')
            ->selectRaw('DATE(DATE_ADD(s.created_at, INTERVAL 330 MINUTE)) d, s.channel, SUM(si.quantity*(si.unit_price-si.unit_cost)) v')->get();

        $rets = DB::table('return_items as ri')->join('sale_returns as r', 'r.id', '=', 'ri.sale_return_id')
            ->join('sale_items as si', 'si.id', '=', 'ri.sale_item_id')->join('sales as s', 's.id', '=', 'r.sale_id')
            ->where('s.sale_type', 'PERFUME')->where('r.created_at', '>=', $from)->where('r.created_at', '<', $to)
            ->when($method, fn ($q) => $q->where('s.payment_method', $method))
            ->tap(fn ($q) => self::sizeClass($q, $decant))
            ->groupBy('d', 'r.channel')
            ->selectRaw('DATE(DATE_ADD(r.created_at, INTERVAL 330 MINUTE)) d, r.channel, SUM(ri.refund_amount - CASE WHEN ri.restocked THEN ri.quantity*si.unit_cost ELSE 0 END) v')->get();

        $out = [];
        $cursor = $from->setTimezone('Asia/Kolkata')->startOfDay();
        $end = $to->setTimezone('Asia/Kolkata');
        for (; $cursor->lt($end); $cursor = $cursor->addDay()) {
            $key = $cursor->format('Y-m-d');
            $at = fn ($rows, $c) => (float) $rows->where('d', $key)->where('channel', $c)->sum('v');
            $store = $at($sales, 'STORE') - $at($rets, 'STORE');
            $web = $at($sales, 'WEBSITE') - $at($rets, 'WEBSITE');
            $out[] = ['date' => $cursor->format('j M'), 'Store' => $store, 'Website' => $web, 'Profit' => $store + $web];
        }
        return $out;
    }
}
