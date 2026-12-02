<?php

namespace App\Http\Controllers;

use App\Services\Analytics;
use App\Services\Profit;
use App\Support\Periods;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/reports. */
class ReportController extends Controller
{
    public function __invoke(Request $request)
    {
        $s = $request->all();
        $r = Periods::for($s['period'] ?? 'month', $s['from'] ?? null, $s['to'] ?? null);
        $pay = in_array($s['pay'] ?? '', ['CASH', 'ONLINE', 'PARTIAL'], true) ? $s['pay'] : null;
        $type = in_array($s['type'] ?? '', ['PERFUME', 'ATTAR'], true) ? $s['type'] : null;

        return Inertia::render('Reports/Index', [
            'range' => ['key' => $r->key, 'label' => $r->label],
            'filters' => ['period' => $r->key, 'from' => $s['from'] ?? null, 'to' => $s['to'] ?? null, 'pay' => $pay, 'type' => $type],
            'cur' => Analytics::stats($r->from, $r->to, $pay, $type),
            'prev' => Analytics::stats($r->prevFrom, $r->prevTo, $pay, $type),
            'profitCur' => Profit::profit($r->from, $r->to, $pay),
            'profitPrev' => Profit::profit($r->prevFrom, $r->prevTo, $pay),
            'daily' => Analytics::daily($r->from, $r->to, $pay, $type),
            'dailyProfit' => Profit::daily($r->from, $r->to, $pay),
            'profitFull' => Profit::profit($r->from, $r->to, $pay, false), 'profitFullPrev' => Profit::profit($r->prevFrom, $r->prevTo, $pay, false),
            'profitDecant' => Profit::profit($r->from, $r->to, $pay, true), 'profitDecantPrev' => Profit::profit($r->prevFrom, $r->prevTo, $pay, true),
            'top' => Analytics::top($r->from, $r->to, 'revenue', $pay, $type),
        ]);
    }
}
