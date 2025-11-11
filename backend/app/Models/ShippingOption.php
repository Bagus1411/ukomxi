<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ShippingOption extends Model
{
	use HasFactory;

	protected $fillable = [
		'code', 'name', 'cost', 'rate_type', 'rate', 'eta_min', 'eta_max', 'active'
	];
	protected $casts = [
		'active' => 'boolean',
		'cost' => 'integer',
		'rate' => 'integer',
		'eta_min' => 'integer',
		'eta_max' => 'integer',
	];
}

