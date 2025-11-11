<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductVariant extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id', 'name', 'sku', 'price', 'compare_at_price', 'stock', 'low_stock_threshold', 'meta',
    ];

    protected $casts = [
        'meta' => 'array',
    ];

    protected $attributes = [
        'stock' => 0,
        'low_stock_threshold' => 0,
    ];

    public function inStock(int $desired = 1): bool
    {
        return $this->stock >= $desired;
    }

    public function isLowStock(): bool
    {
        return $this->low_stock_threshold > 0 && $this->stock <= $this->low_stock_threshold;
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }
}
