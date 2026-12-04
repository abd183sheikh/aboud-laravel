<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Settings;
use App\Models\User;
use App\Services\SalesService;
use App\Support\Periods;
use App\Support\SalesQuery;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/sales, the POS pages, the attar pages and the sale actions. */
class SalesController extends Controller
{
    private const PER = 20;

    public function index(Request $request)
    {
        $s = $request->all();
        $r = Periods::for($s['period'] ?? 'month', $s['from'] ?? null, $s['to'] ?? null);
        $page = max(1, (int) ($s['page'] ?? 1));
        $sort = $s['sort'] ?? '';
        $query = SalesQuery::build($s, $r);
        $count = (clone $query)->count();
        $sum = (float) (clone $query)->sum('total');
        $rows = (clone $query)
            ->orderBy($sort === 'old' ? 'created_at' : ($sort === 'high' || $sort === 'low' ? 'total' : 'created_at'), $sort === 'old' || $sort === 'low' ? 'asc' : 'desc')
            ->with(['items', 'user', 'saleReturns'])
            ->skip(($page - 1) * self::PER)->take(self::PER)->get();

        return Inertia::render('Sales/Index', [
            'filters' => $s,
            'range' => ['key' => $r->key, 'label' => $r->label],
            'rows' => $rows->map(fn (Sale $x) => [
                'id' => $x->id, 'receiptNo' => $x->id, 'saleType' => $x->sale_type, 'channel' => $x->channel,
                'total' => (float) $x->total, 'paymentMethod' => $x->payment_method,
                'cashAmount' => (float) $x->cash_amount, 'onlineAmount' => (float) $x->online_amount,
                'returned' => (float) $x->saleReturns->sum('refund_total'), 'customerName' => $x->customer_name, 'note' => $x->note,
                'userName' => $x->user->name, 'createdAt' => $x->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                'items' => $x->items->map(fn ($i) => ['id' => $i->id, 'quantity' => $i->quantity, 'productName' => $i->product_name, 'size' => $i->size, 'unitPrice' => (float) $i->unit_price])->values(),
            ])->values(),
            'count' => $count, 'sum' => $sum, 'page' => $page, 'per' => self::PER,
            'brands' => Brand::orderBy('name')->get(['id', 'name']),
            'users' => User::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function newSale(Request $request)
    {
        return Inertia::render('Sales/New', [
            'products' => $this->posProducts(),
            'currency' => Settings::current()->currency,
            'done' => $request->query('done'),
            'postUrl' => $request->user()->role === 'OWNER' ? '/sales' : '/new-sale',
        ]);
    }

    /** Cost price is deliberately not sent to the browser. */
    private function posProducts(): array
    {
        return Product::with('brand')->where('status', 'ACTIVE')
            ->whereHas('brand', fn ($q) => $q->where('status', 'ACTIVE'))
            ->orderBy('name')->get()->map(fn ($p) => [
                'id' => $p->id, 'name' => $p->name, 'brand' => $p->brand->name, 'brandId' => $p->brand_id, 'size' => $p->size,
                'sku' => $p->sku, 'price' => (float) $p->selling_price, 'stock' => $p->stock, 'low' => $p->low_stock_threshold,
                'description' => $p->description ?? '',
            ])->values()->all();
    }

    public function attarForm()
    {
        $names = \DB::table('sale_items')->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.sale_type', 'ATTAR')->distinct()->orderBy('sale_items.product_name')->limit(100)->pluck('sale_items.product_name');
        $sizes = \DB::table('sale_items')->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->where('sales.sale_type', 'ATTAR')->where('sale_items.size', '!=', '')->distinct()->orderBy('sale_items.size')->limit(20)->pluck('sale_items.size');
        return Inertia::render('Sales/Attar', [
            'names' => $names, 'sizes' => $sizes,
            'postUrl' => request()->user()->role === 'OWNER' ? '/sales/attar' : '/new-attar',
        ]);
    }

    public function storePerfume(Request $request)
    {
        $d = $request->validate([
            'channel' => 'required|in:STORE,WEBSITE', 'note' => 'nullable|string|max:500', 'customerName' => 'required|string|max:100',
            'paymentMethod' => 'required|in:CASH,ONLINE,PARTIAL', 'cashAmount' => 'nullable|numeric|min:0|max:99999999',
            'externalOrderId' => 'nullable|string|max:80',
            'items' => 'required|array|min:1|max:50',
            'items.*.productId' => 'required|integer', 'items.*.quantity' => 'required|integer|min:1|max:10000',
            'items.*.unitPrice' => 'required|numeric|gt:0|max:9999999',
        ], ['items.min' => 'Add at least one perfume.', 'customerName.required' => "Enter the customer's name."]);
        if (count(array_unique(array_column($d['items'], 'productId'))) !== count($d['items'])) {
            return back()->withErrors(['items' => 'Each perfume can appear once. Change its quantity instead.']);
        }
        try {
            $sale = SalesService::recordSale($request->user(), $d);
        } catch (\DomainException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        }
        return redirect("/receipt/{$sale->id}");
    }

    public function storeAttar(Request $request)
    {
        $d = $request->validate([
            'items' => 'required|array|min:1|max:30',
            'items.*.attarName' => 'required|string|max:100', 'items.*.size' => 'required|string|max:20',
            'items.*.unitPrice' => 'required|numeric|gt:0|max:9999999', 'items.*.quantity' => 'required|integer|min:1|max:10000',
            'channel' => 'required|in:STORE,WEBSITE', 'paymentMethod' => 'required|in:CASH,ONLINE,PARTIAL',
            'cashAmount' => 'nullable|numeric|min:0|max:99999999', 'customerName' => 'required|string|max:100', 'note' => 'nullable|string|max:500',
        ], ['customerName.required' => "Enter the customer's name."]);
        $d['attarItems'] = $d['items'];
        try {
            $sale = SalesService::recordAttarSale($request->user(), $d);
        } catch (\DomainException $e) {
            return back()->withErrors(['items' => $e->getMessage()]);
        }
        return redirect("/receipt/{$sale->id}");
    }
}
