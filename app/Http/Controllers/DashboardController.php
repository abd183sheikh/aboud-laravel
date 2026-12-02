<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\Settings;
use App\Services\Analytics;
use App\Services\Profit;
use App\Support\Periods;
use Inertia\Inertia;

/** Port of (owner)/dashboard (KPI cards and recent activity). */
class DashboardController extends Controller
{
    public function __invoke()
    {
        $today = Periods::for('today');
        $month = Periods::for('month');
        $m30 = Periods::for('1m');
        $m6 = Periods::for('6m');

        $st = Analytics::stats($today->from, $today->to);
        $pToday = Profit::profit($today->from, $today->to);
        $pMonth = Profit::profit($month->from, $month->to);
        $pTodayFull = Profit::profit($today->from, $today->to, null, false); // full bottles
        $pTodayDec = Profit::profit($today->from, $today->to, null, true);   // 10ml decants
        $pMonthFull = Profit::profit($month->from, $month->to, null, false);
        $pMonthDec = Profit::profit($month->from, $month->to, null, true);
        $active = Product::where('status', 'ACTIVE');

        return Inertia::render('Dashboard', [
            'currency' => Settings::current()->currency,
            'kpis' => [
                'todayRevenue' => $st['revenue'], 'salesToday' => $st['orders'], 'unitsToday' => $st['units'],
                'refundedToday' => $st['refunds'], 'storeToday' => $st['store'], 'webToday' => $st['web'],
                'attarToday' => Analytics::stats($today->from, $today->to, null, 'ATTAR')['revenue'],
                'perfumeProfitToday' => $pTodayFull['total']['profit'], 'decantProfitToday' => $pTodayDec['total']['profit'],
                'storeProfitToday' => $pToday['store']['profit'], 'webProfitToday' => $pToday['web']['profit'],
                'perfumeProfitMonth' => $pMonthFull['total']['profit'], 'decantProfitMonth' => $pMonthDec['total']['profit'],
                'products' => (clone $active)->fullBottle()->count(), 'unitsInStock' => (int) (clone $active)->fullBottle()->sum('stock'),
                'decantProducts' => (clone $active)->decant()->count(), 'decantUnits' => (int) (clone $active)->decant()->sum('stock'),
                'inventoryCost' => (clone $active)->fullBottle()->get()->sum(fn ($p) => $p->stock * (float) $p->cost_price),
                'low' => (clone $active)->where('stock', '>', 0)->whereColumn('stock', '<=', 'low_stock_threshold')->count(),
                'out' => (clone $active)->where('stock', 0)->count(),
            ],
            'daily' => Analytics::daily($m30->from, $m30->to),
            'recentSales' => Sale::with('user')->latest('created_at')->take(6)->get()->map(fn ($s) => [
                'id' => $s->id, 'channel' => $s->channel, 'total' => (float) $s->total, 'userName' => $s->user->name,
                'createdAt' => $s->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
            ])->values(),
            'alertCount' => Notification::where('resolved', false)->count(),
            'monthly' => Analytics::monthly($m6->from),
            'top' => Analytics::top($m30->from, $m30->to, 'revenue'),
            'lowStock' => (clone $active)->whereRaw('stock <= low_stock_threshold')->orderBy('stock')->take(6)->get()
                ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'size' => $p->size, 'stock' => $p->stock])->values(),
            'recentStock' => StockMovement::with(['product', 'user'])->where('type', 'STOCK_IN')->latest('created_at')->take(5)->get()->map(fn ($m) => [
                'id' => $m->id, 'name' => $m->product->name, 'size' => $m->product->size, 'quantity' => $m->quantity,
                'userName' => $m->user->name, 'createdAt' => $m->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
            ])->values(),
        ]);
    }
}
