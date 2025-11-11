<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'shipping_address_id',
        'status',
        'subtotal',
        'discount_total',
        'tax_total',
        'tax_rate',
        'shipping_cost',
        'total',
        'midtrans_fee',
        'grand_total',
        'shipping_method_code',
        'shipping_eta_min',
        'shipping_eta_max',
        'payment_method',
        'payment_status',
        'payment_provider',
        'payment_token',
        'payment_reference',
        'payment_redirect_url',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function shippingAddress(): BelongsTo
    {
        return $this->belongsTo(Address::class, 'shipping_address_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
