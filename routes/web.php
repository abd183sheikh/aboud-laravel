<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\NotificationsApiController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReceiptController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReturnController;
use App\Http\Controllers\ReturnSlipController;
use App\Http\Controllers\SalesController;
use App\Http\Controllers\SalesPdfController;
use App\Http\Controllers\StockController;
use App\Http\Controllers\TopSellingController;
use Illuminate\Support\Facades\Route;

// ----- Public -----
Route::get('/', fn () => redirect(auth()->check()
    ? (auth()->user()->role === 'OWNER' ? '/dashboard' : '/new-sale') : '/login'));
Route::get('/login', [AuthController::class, 'loginForm'])->name('login');
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth');
Route::get('/change-password', [AuthController::class, 'changePasswordForm'])->middleware('auth');
Route::post('/change-password', [AuthController::class, 'changePassword'])->middleware('auth');

// ----- Signed in, password settled -----
Route::middleware(['auth', 'app.user'])->group(function () {
    Route::get('/api/notifications', NotificationsApiController::class);
    // Owner, or salesperson while the owner's "add inventory" switch is on. CatalogController::creatorOnly() checks that on every request.
    Route::post('/brands', [CatalogController::class, 'createBrand']);
    Route::post('/products', [CatalogController::class, 'createProduct']);
    Route::get('/receipt/{sale}', [ReceiptController::class, 'show']);
    Route::get('/return-slip/{saleReturn}', [ReturnSlipController::class, 'show']);

    // ----- Owner -----
    Route::middleware('role:OWNER')->group(function () {
        Route::get('/dashboard', DashboardController::class);
        Route::get('/sales', [SalesController::class, 'index']);
        Route::get('/sales/new', [SalesController::class, 'newSale']);
        Route::post('/sales', [SalesController::class, 'storePerfume']);
        Route::get('/sales/attar', [SalesController::class, 'attarForm']);
        Route::post('/sales/attar', [SalesController::class, 'storeAttar']);
        Route::get('/api/sales-pdf', SalesPdfController::class);

        Route::get('/inventory', [InventoryController::class, 'index']);
        Route::get('/inventory/add', [InventoryController::class, 'add']);
        Route::post('/inventory/add', [CatalogController::class, 'addStock']);
        Route::post('/inventory/adjust', [CatalogController::class, 'adjustStock']);
        Route::post('/inventory/use-bottle', [CatalogController::class, 'useBottle']);
        Route::post('/inventory/permission', [CatalogController::class, 'setSalesPermission']);

        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{product}', [ProductController::class, 'edit']);
        Route::post('/products/{product}', [CatalogController::class, 'updateProduct']);
        Route::post('/products/{product}/toggle', [CatalogController::class, 'toggleProduct']);

        Route::get('/brands', fn () => redirect('/products?view=brands'));
        Route::post('/brands/{brand}', [CatalogController::class, 'updateBrand']);
        Route::post('/brands/{brand}/toggle', [CatalogController::class, 'toggleBrand']);

        Route::get('/returns', [ReturnController::class, 'history']);
        Route::get('/returns/new', fn (\Illuminate\Http\Request $r) => app(ReturnController::class)->find($r, true));
        Route::post('/returns/new', [ReturnController::class, 'store']);

        Route::get('/reports', ReportController::class);
        Route::get('/top-selling', TopSellingController::class);
        Route::get('/notifications', NotificationController::class);

        Route::get('/staff', [AdminController::class, 'staff']);
        Route::post('/staff/reset', [AdminController::class, 'resetSalesPassword']);
        Route::get('/settings', [AdminController::class, 'settings']);
        Route::post('/settings', [AdminController::class, 'updateSettings']);
        Route::get('/audit', [AdminController::class, 'audit']);
    });

    // ----- Salesperson -----
    Route::middleware('role:SALESPERSON')->group(function () {
        Route::get('/new-sale', [SalesController::class, 'newSale']);
        Route::post('/new-sale', [SalesController::class, 'storePerfume']);
        Route::get('/new-attar', [SalesController::class, 'attarForm']);
        Route::post('/new-attar', [SalesController::class, 'storeAttar']);
        Route::get('/new-return', fn (\Illuminate\Http\Request $r) => app(ReturnController::class)->find($r, false));
        Route::post('/new-return', [ReturnController::class, 'store']);
        Route::get('/stock/add', [StockController::class, 'add']);
        Route::post('/stock/add', [CatalogController::class, 'addStock']);
    });
});
