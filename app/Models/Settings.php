<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Settings extends Model
{
    protected $table = 'settings';
    public $incrementing = false;
    public $timestamps = false;
    protected $guarded = [];
    protected $casts = ['sales_can_add_inventory' => 'boolean', 'sales_inventory_expires_at' => 'datetime'];

    /** Singleton row, id = 1. Same as db.settings.findUnique({ where: { id: 1 } }). */
    public static function current(): self
    {
        return self::firstOrCreate(['id' => 1]);
    }
}
