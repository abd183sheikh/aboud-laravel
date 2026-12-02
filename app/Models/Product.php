<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $guarded = ['id'];
    protected $casts = ['cost_price' => 'decimal:2', 'selling_price' => 'decimal:2', 'stock' => 'integer', 'low_stock_threshold' => 'integer'];
    /** 10ml decants are counted separately from full bottles. Size is stored as "10" or "10ml". */
    public static function isDecantSize(?string $size): bool { return in_array(str_replace(' ', '', strtolower((string) $size)), ['10', '10ml'], true); }
    public function scopeDecant($q) { return $q->whereRaw("REPLACE(LOWER(size), ' ', '') IN ('10','10ml')"); }
    public function scopeFullBottle($q) { return $q->whereRaw("REPLACE(LOWER(size), ' ', '') NOT IN ('10','10ml')"); }
    public function brand() { return $this->belongsTo(Brand::class); }
    public function movements() { return $this->hasMany(StockMovement::class); }
}
