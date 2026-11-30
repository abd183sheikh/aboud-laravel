<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaleItem extends Model
{
    public $timestamps = false;
    protected $guarded = ['id'];
    protected $casts = ['unit_price' => 'decimal:2', 'default_price' => 'decimal:2', 'unit_cost' => 'decimal:2'];
    public function sale() { return $this->belongsTo(Sale::class); }
    public function product() { return $this->belongsTo(Product::class); }
    public function returnItems() { return $this->hasMany(ReturnItem::class); }
}
