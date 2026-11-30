<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    public $timestamps = false;
    protected $guarded = ['id'];
    protected $casts = ['resolved' => 'boolean', 'created_at' => 'datetime'];
    public function product() { return $this->belongsTo(Product::class); }
}
