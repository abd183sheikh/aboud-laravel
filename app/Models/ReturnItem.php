<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReturnItem extends Model
{
    public $timestamps = false;
    protected $guarded = ['id'];
    protected $casts = ['refund_amount' => 'decimal:2', 'restocked' => 'boolean'];
    public function saleReturn() { return $this->belongsTo(SaleReturn::class, 'sale_return_id'); }
    public function saleItem() { return $this->belongsTo(SaleItem::class); }
    public function product() { return $this->belongsTo(Product::class); }
}
