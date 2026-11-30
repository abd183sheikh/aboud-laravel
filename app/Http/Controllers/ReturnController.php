<?php

namespace App\Http\Controllers;

use App\Models\ReturnItem;
use App\Models\Sale;
use App\Models\SaleReturn;
use App\Services\ReturnService;
use App\Support\Periods;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/returns, the return pages (owner and staff) and actions/returns.ts. */
class ReturnController extends Controller
{
    private const PER = 20, STAFF_PERIODS = ['today', '7d', '1m'];

    public function history(Request $request)
    {
        $s = $request->all();
        $r = Periods::for($s['period'] ?? '1m', $s['from'] ?? null, $s['to'] ?? null);
        $type = in_array($s['type'] ?? '', ['ATTAR', 'PERFUME'], true) ? $s['type'] : null;
        $q = SaleReturn::query()->where('created_at', '>=', $r->from)->where('created_at', '<', $r->to)
            ->when($type, fn ($x) => $x->whereHas('sale', fn ($y) => $y->where('sale_type', $type)));
        $page = max(1, (int) ($s['page'] ?? 1));
        $ids = (clone $q)->pluck('id');
        return Inertia::render('Returns/Index', [
            'range' => ['key' => $r->key, 'label' => $r->label], 'type' => $type, 'filters' => $s,
            'count' => (clone $q)->count(),
            'refunded' => (float) (clone $q)->sum('refund_total'),
            'bottlesBack' => (int) ReturnItem::whereIn('sale_return_id', $ids)->where('restocked', true)->sum('quantity'),
            'page' => $page, 'per' => self::PER,
            'rows' => (clone $q)->with(['items', 'sale', 'user'])->orderByDesc('created_at')
                ->skip(($page - 1) * self::PER)->take(self::PER)->get()->map(fn ($x) => [
                    'id' => $x->id, 'returnNo' => $x->id, 'createdAt' => $x->created_at?->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                    'saleId' => $x->sale_id, 'receiptNo' => $x->sale?->id, 'refundTotal' => (float) $x->refund_total,
                    'refundMethod' => $x->refund_method, 'userName' => $x->user?->name ?? '-', 'reason' => $x->reason,
                    'items' => $x->items->map(fn ($i) => ['id' => $i->id, 'quantity' => $i->quantity, 'productName' => $i->product_name, 'size' => $i->size, 'restocked' => (bool) $i->restocked, 'condition' => $i->condition])->values(),
                ])->values(),
        ]);
    }

    /** Find a sale by receipt number, or browse orders. $owner decides the period limits and the action URL. */
    public function find(Request $request, bool $owner)
    {
        $s = $request->all();
        $period = $owner ? ($s['period'] ?? 'today') : (in_array($s['period'] ?? '', self::STAFF_PERIODS, true) ? $s['period'] : 'today');
        $r = Periods::for($period, $owner ? ($s['from'] ?? null) : null, $owner ? ($s['to'] ?? null) : null);
        $base = $owner ? '/returns/new' : '/new-return';

        if (! empty($s['sale'])) {
            $sale = ctype_digit((string) $s['sale']) ? Sale::with('items')->find((int) $s['sale']) : null;
            $items = $sale ? $sale->items->map(fn ($i) => [
                'id' => $i->id, 'name' => $i->product_name, 'brand' => $i->brand_name, 'size' => $i->size,
                'unitPrice' => (float) $i->unit_price, 'noStock' => $i->product_id === null,
                'remaining' => $i->quantity - (int) ReturnItem::where('sale_item_id', $i->id)->sum('quantity'),
            ])->values()->all() : [];
            return Inertia::render('Returns/Find', [
                'mode' => 'sale', 'base' => $base, 'query' => $s,
                'sale' => $sale ? ['id' => $sale->id, 'receiptNo' => $sale->id, 'createdAt' => $sale->created_at?->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'), 'channel' => $sale->channel, 'customerName' => $sale->customer_name] : null,
                'items' => $items,
            ]);
        }

        $q = trim((string) ($s['q'] ?? ''));
        $query = Sale::query()->where('created_at', '>=', $r->from)->where('created_at', '<', $r->to)
            ->when(in_array($s['channel'] ?? '', ['STORE', 'WEBSITE'], true), fn ($x) => $x->where('channel', $s['channel']))
            ->when(in_array($s['type'] ?? '', ['ATTAR', 'PERFUME'], true), fn ($x) => $x->where('sale_type', $s['type']))
            ->when($q !== '', function ($x) use ($q) {
                $x->where(function ($y) use ($q) {
                    if (ctype_digit($q)) { $y->orWhere('id', (int) $q); }
                    $y->orWhere('customer_name', 'like', "%{$q}%")
                        ->orWhereHas('items', fn ($i) => $i->where('product_name', 'like', "%{$q}%")->orWhere('brand_name', 'like', "%{$q}%"));
                });
            });
        $page = max(1, (int) ($s['page'] ?? 1));
        return Inertia::render('Returns/Find', [
            'mode' => 'list', 'base' => $base, 'query' => $s, 'range' => ['key' => $r->key, 'label' => $r->label],
            'count' => (clone $query)->count(), 'page' => $page, 'per' => self::PER,
            'rows' => (clone $query)->with('items.returnItems')->orderByDesc('created_at')
                ->skip(($page - 1) * self::PER)->take(self::PER)->get()->map(function ($x) {
                    $sold = $x->items->sum('quantity');
                    $back = $x->items->sum(fn ($i) => $i->returnItems->sum('quantity'));
                    return [
                        'id' => $x->id,
                        'receiptNo' => $x->id, 'createdAt' => $x->created_at?->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                        'customerName' => $x->customer_name, 'paymentMethod' => $x->payment_method, 'total' => (float) $x->total,
                        'back' => $back, 'full' => $back >= $sold,
                        'items' => $x->items->map(fn ($i) => ['id' => $i->id, 'quantity' => $i->quantity, 'productName' => $i->product_name, 'size' => $i->size])->values(),
                    ];
                })->values(),
        ]);
    }

    public function store(Request $request)
    {
        $d = $request->validate([
            'saleId' => 'required|integer', 'token' => 'required|string|min:8|max:64', 'refundMethod' => 'required|in:CASH,ONLINE',
            'reason' => 'required|string|min:3|max:500',
            'items' => 'required|array|min:1|max:50',
            'items.*.saleItemId' => 'required|integer', 'items.*.quantity' => 'required|integer|min:1',
            'items.*.refundAmount' => 'required|numeric|gt:0|max:9999999',
            'items.*.condition' => 'required|in:SEALED,OPENED,DAMAGED,NO_STOCK',
        ], ['reason.min' => 'Please give a reason for the return.', 'items.min' => 'Choose at least one item to return.']);
        if (count(array_unique(array_column($d['items'], 'saleItemId'))) !== count($d['items'])) {
            return back()->withErrors(['items' => 'Each item can appear once.']);
        }
        try {
            $r = ReturnService::record($request->user(), $d);
        } catch (\DomainException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        } catch (UniqueConstraintViolationException) {
            // A double click: the same return token was already saved.
            $ex = SaleReturn::where('token', $d['token'])->first();
            if ($ex) { return redirect("/return-slip/{$ex->id}"); }
            return back()->withErrors(['items' => 'The return could not be saved. Nothing was changed.']);
        }
        return redirect("/return-slip/{$r->id}");
    }
}
