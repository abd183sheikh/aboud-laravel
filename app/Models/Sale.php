<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $guarded = ['id'];
    protected $casts = ['total' => 'decimal:2', 'cash_amount' => 'decimal:2', 'online_amount' => 'decimal:2'];
    public function items() { return $this->hasMany(SaleItem::class); }
    public function user() { return $this->belongsTo(User::class); }
    public function saleReturns() { return $this->hasMany(SaleReturn::class); }
}
