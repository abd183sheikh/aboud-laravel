<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('username', 60)->unique();
            $t->string('name');
            $t->enum('role', ['OWNER', 'SALESPERSON']);
            $t->string('password');
            $t->boolean('must_change_password')->default(true);
            $t->boolean('active')->default(true);
            $t->timestamps();
        });

        Schema::create('brands', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80)->unique();
            $t->text('description')->nullable();
            $t->enum('status', ['ACTIVE', 'ARCHIVED'])->default('ACTIVE');
            $t->timestamps();
        });

        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('sku', 40)->unique();
            $t->foreignId('brand_id')->constrained('brands');
            $t->string('name', 120);
            $t->string('size', 20);
            $t->decimal('cost_price', 12, 2);
            $t->decimal('selling_price', 12, 2);
            $t->integer('stock')->default(0);
            $t->integer('low_stock_threshold')->default(5);
            $t->string('image_url')->nullable();
            $t->text('description')->nullable();
            $t->enum('status', ['ACTIVE', 'ARCHIVED'])->default('ACTIVE');
            $t->timestamps();
            $t->index('name');
            $t->index('stock');
            $t->index('status');
        });

        Schema::create('settings', function (Blueprint $t) {
            $t->unsignedTinyInteger('id')->primary();
            $t->string('business_name')->default('Aboud Perfumes');
            $t->string('currency', 3)->default('INR');
            $t->string('timezone')->default('Asia/Kolkata');
            $t->integer('default_low_stock')->default(5);
            $t->boolean('sales_can_add_inventory')->default(false);
            $t->timestamp('sales_inventory_expires_at')->nullable();
        });

        Schema::create('stock_movements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained('products');
            $t->foreignId('user_id')->constrained('users');
            $t->enum('type', ['STOCK_IN', 'SALE', 'RETURN', 'ADJUSTMENT', 'DAMAGE', 'OPENING_STOCK']);
            $t->integer('quantity');
            $t->integer('previous_stock');
            $t->integer('new_stock');
            $t->decimal('unit_cost', 12, 2)->nullable();
            $t->string('supplier')->nullable();
            $t->text('note')->nullable();
            $t->string('reference')->nullable();
            $t->timestamps();
            $t->index(['product_id', 'created_at']);
            $t->index('type');
        });

        Schema::create('sales', function (Blueprint $t) {
            $t->id(); // also the receipt number
            $t->enum('channel', ['STORE', 'WEBSITE']);
            $t->enum('sale_type', ['PERFUME', 'ATTAR'])->default('PERFUME');
            $t->decimal('total', 12, 2);
            $t->text('note')->nullable();
            $t->string('external_order_id')->nullable();
            $t->string('customer_name')->nullable();
            $t->enum('payment_method', ['CASH', 'ONLINE', 'PARTIAL'])->default('CASH');
            $t->decimal('cash_amount', 12, 2)->default(0);
            $t->decimal('online_amount', 12, 2)->default(0);
            $t->foreignId('user_id')->constrained('users');
            $t->timestamps();
            $t->unique(['channel', 'external_order_id']);
            $t->index('created_at');
            $t->index(['channel', 'created_at']);
            $t->index(['payment_method', 'created_at']);
            $t->index(['sale_type', 'created_at']);
            $t->index('user_id');
        });

        Schema::create('sale_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $t->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $t->integer('quantity');
            $t->decimal('unit_price', 12, 2);
            $t->decimal('default_price', 12, 2);
            $t->decimal('unit_cost', 12, 2);
            $t->string('product_name');
            $t->string('brand_name');
            $t->string('size');
            $t->index('product_id');
        });

        Schema::create('sale_returns', function (Blueprint $t) {
            $t->id(); // also the return number
            $t->string('token')->unique();
            $t->foreignId('sale_id')->constrained('sales');
            $t->enum('channel', ['STORE', 'WEBSITE']);
            $t->enum('refund_method', ['CASH', 'ONLINE']);
            $t->decimal('refund_total', 12, 2);
            $t->text('reason');
            $t->foreignId('user_id')->constrained('users');
            $t->timestamps();
            $t->index('created_at');
            $t->index(['channel', 'created_at']);
        });

        Schema::create('return_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('sale_return_id')->constrained('sale_returns')->cascadeOnDelete();
            $t->foreignId('sale_item_id')->constrained('sale_items');
            $t->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $t->integer('quantity');
            $t->decimal('refund_amount', 12, 2);
            $t->enum('condition', ['SEALED', 'OPENED', 'DAMAGED', 'NO_STOCK']);
            $t->boolean('restocked');
            $t->string('product_name');
            $t->string('brand_name');
            $t->string('size');
        });

        Schema::create('notifications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained('products');
            $t->string('kind');
            $t->string('message');
            $t->boolean('resolved')->default(false);
            $t->timestamp('created_at')->useCurrent();
            $t->index(['product_id', 'kind', 'resolved']);
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action');
            $t->string('entity')->nullable();
            $t->string('entity_id')->nullable();
            $t->json('metadata')->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['action', 'created_at']);
            $t->index('user_id');
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'notifications', 'return_items', 'sale_returns', 'sale_items', 'sales', 'stock_movements', 'settings', 'products', 'brands', 'users'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
