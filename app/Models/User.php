<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

class User extends Authenticatable
{
    protected $guarded = ['id'];
    protected $hidden = ['password', 'remember_token'];
    protected $casts = ['must_change_password' => 'boolean', 'active' => 'boolean', 'password' => 'hashed'];

    public function sales() { return $this->hasMany(Sale::class); }
    public function movements() { return $this->hasMany(StockMovement::class); }
}
