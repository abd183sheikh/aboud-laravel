<?php

namespace App\Http\Controllers;

use App\Services\Analytics;
use App\Support\Periods;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Port of (owner)/top-selling. */
class TopSellingController extends Controller
{
    public function __invoke(Request $request)
    {
        $key = in_array($request->query('period', ''), ['week', 'month', '3m', '6m', '12m'], true) ? $request->query('period') : 'month';
        $r = Periods::for($key);
        $by = $request->query('by') === 'revenue' ? 'revenue' : 'qty';
        return Inertia::render('TopSelling/Index', [
            'range' => ['key' => $r->key, 'label' => $r->label], 'by' => $by,
            'rows' => Analytics::top($r->from, $r->to, $by),
        ]);
    }
}
