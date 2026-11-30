<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $guarded = ['id'];
    protected $casts = ['cost_price' => 'decimal:2', 'selling_price' => 'decimal:2', 'stock' => 'integer', 'low_stock_threshold' => 'integer'];
    public function brand() { return $this->belongsTo(Brand::class); }
    public function movements() { return $this->hasMany(StockMovement::class); }
}
