<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Discount;
use App\Models\Product;
use Illuminate\Support\Collection;

class DiscountService
{
    public function findActiveByCode(?string $code): ?Discount
    {
        if (!$code) return null;
        $discount = Discount::where('code', $code)->first();
        if (!$discount) return null;
        if (!$discount->is_active) return null;
        $now = now();
        if ($discount->starts_at && $discount->starts_at->isFuture()) return null;
        if ($discount->ends_at && $discount->ends_at->isPast()) return null;
        return $discount;
    }

    public function eligibleProductIds(Discount $discount): ?Collection
    {
        if ($discount->scope !== 'item') return null;
        $productIds = $discount->products()->pluck('products.id');
        $categoryProductIds = collect();
        $categoryIds = $discount->categories()->pluck('categories.id');
        if ($categoryIds->isNotEmpty()) {
            $categoryProductIds = Product::whereIn('category_id', $categoryIds)->pluck('id');
        }
        return $productIds->merge($categoryProductIds)->unique();
    }
}
