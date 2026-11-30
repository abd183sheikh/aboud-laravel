<?php

namespace App\Http\Controllers;

use App\Services\Inventory;
use App\Support\StockForm;
use Inertia\Inertia;

/** Port of (sales)/stock/add. Only shown while the owner's switch is on. */
class StockController extends Controller
{
    public function add()
    {
        if (! Inventory::salesCanAddStock()) {
            return redirect('/new-sale');
        }
        return Inertia::render('Stock/Add', StockForm::data());
    }
}
