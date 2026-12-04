<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\Settings;
use App\Models\User;
use App\Services\Audit;
use App\Services\SalesPdf;
use App\Support\Periods;
use App\Support\SalesQuery;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Port of app/api/sales-pdf/route.ts. Owner only, max 10,000 sales. */
class SalesPdfController extends Controller
{
    private const MAX = 10000;
    private const SORT = ['old' => 'Oldest first', 'high' => 'Highest total', 'low' => 'Lowest total'];

    public function __invoke(Request $request): Response|JsonResponse
    {
        $u = $request->user();
        if ($u->role !== 'OWNER') {
            return response()->json(['error' => 'Only the owner can download reports.'], 403);
        }
        $sp = $request->only(['period', 'from', 'to', 'channel', 'pay', 'type', 'q', 'brand', 'user', 'sort']);
        $r = Periods::for($sp['period'] ?? 'month', $sp['from'] ?? null, $sp['to'] ?? null);
        $query = SalesQuery::build($sp, $r);
        $count = (clone $query)->count();
        if ($count > self::MAX) {
            return response()->json(['error' => "Too many sales ({$count}). Narrow the date range to ".self::MAX.' or fewer.'], 422);
        }
        $sort = $sp['sort'] ?? ''; // same ordering as the Sales page
        $sales = $query->orderBy($sort === 'high' || $sort === 'low' ? 'total' : 'created_at', $sort === 'old' || $sort === 'low' ? 'asc' : 'desc')
            ->with(['items', 'user', 'saleReturns'])->get();
        $last = $r->to->subSecond();
        $range = Periods::fmtDate($r->from).' to '.Periods::fmtDate($last);
        $filters = [['Period', "{$r->label} ({$range})"]];
        if (in_array($sp['channel'] ?? '', ['STORE', 'WEBSITE'], true)) {
            $filters[] = ['Channel', $sp['channel'] === 'STORE' ? 'Store' : 'Website'];
        }
        if (in_array($sp['pay'] ?? '', ['CASH', 'ONLINE', 'PARTIAL'], true)) {
            $filters[] = ['Payment', ucfirst(strtolower($sp['pay']))];
        }
        if (in_array($sp['type'] ?? '', ['ATTAR', 'PERFUME'], true)) {
            $filters[] = ['Type', $sp['type'] === 'ATTAR' ? 'Attar' : 'Perfumes'];
        }
        if (! empty($sp['brand'])) { $filters[] = ['Brand', $sp['brand']]; }
        if (! empty($sp['q'])) { $filters[] = ['Product', $sp['q']]; }
        if (! empty($sp['customer'])) { $filters[] = ['Customer', $sp['customer']]; }
        if (! empty($sp['user']) && ($staff = User::find($sp['user']))) { $filters[] = ['Salesperson', $staff->name]; }
        $filters[] = ['Sort', self::SORT[$sp['sort'] ?? ''] ?? 'Newest first'];

        $pdf = SalesPdf::render([
            'business' => Settings::current()->business_name,
            'generated' => now()->setTimezone('Asia/Kolkata')->format('d M Y, h:i A'),
            'rangeLabel' => "{$r->label}: {$range}",
            'filters' => $filters,
            'sales' => $sales->map(fn (Sale $s) => [
                'receiptNo' => $s->id, 'createdAt' => $s->created_at->setTimezone('Asia/Kolkata')->format('d M Y, h:i A'),
                'channel' => $s->channel, 'paymentMethod' => $s->payment_method, 'total' => (float) $s->total,
                'cashAmount' => (float) $s->cash_amount, 'onlineAmount' => (float) $s->online_amount,
                'returned' => (float) $s->saleReturns->sum('refund_total'), 'customerName' => $s->customer_name,
                'note' => $s->note, 'userName' => $s->user->name,
                'items' => $s->items->map(fn ($i) => ['quantity' => $i->quantity, 'productName' => $i->product_name, 'size' => $i->size, 'unitPrice' => (float) $i->unit_price])->all(),
            ])->all(),
        ]);
        Audit::log('SALES_PDF_EXPORTED', $u->id, 'Sale', null, ['count' => $count, 'period' => $r->key, 'channel' => $sp['channel'] ?? null, 'pay' => $sp['pay'] ?? null]);

        $ymd = fn (CarbonImmutable $d) => $d->setTimezone('Asia/Kolkata')->format('Y-m-d');
        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="aboud-sales-'.$ymd($r->from).'-to-'.$ymd($last).'.pdf"',
            'Cache-Control' => 'no-store',
        ]);
    }
}
