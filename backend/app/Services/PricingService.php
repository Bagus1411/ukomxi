<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Discount;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Support\Collection;

class PricingService
{
    public function linePrice(Product $product, ?ProductVariant $variant): int
    {
        // Prefer variant price if set; fallback to product price
        return (int) ($variant?->price ?? $product->price ?? 0);
    }

    public function summarize(Collection $items, int $shipping = 0, float $taxRate = 0.0): array
    {
        $subtotal = 0;
        foreach ($items as $it) {
            $subtotal += (int) $it['unit_price'] * (int) $it['quantity'];
        }
        $tax = (int) round(max(0, $subtotal) * ($taxRate / 100));
        $discount = 0; // applied later via applyDiscount or external loyalty rules
        $total = max(0, $subtotal + $shipping + $tax - $discount);
        return compact('subtotal', 'shipping', 'tax', 'discount', 'total');
    }

    // $eligibleItemIds can be null when discount scope is 'order'; make it explicitly nullable
    public function applyDiscount(array $summary, Discount $discount, Collection $items, ?Collection $eligibleItemIds = null): array
    {
        $discountAmount = 0;
        $now = now();
        if (!$discount->is_active) return $summary;
        if ($discount->starts_at && $discount->starts_at->isFuture()) return $summary;
        if ($discount->ends_at && $discount->ends_at->isPast()) return $summary;
        if ($discount->min_subtotal && $summary['subtotal'] < $discount->min_subtotal) return $summary;

        if ($discount->scope === 'order') {
            if ($discount->type === 'percent') {
                // value in basis points
                $discountAmount = (int) floor($summary['subtotal'] * ($discount->value / 10000));
            } else {
                $discountAmount = (int) $discount->value;
            }
        } else {
            // item scope: only apply to eligible items
            $base = 0;
            foreach ($items as $it) {
                if ($eligibleItemIds && !$eligibleItemIds->contains($it['product_id'])) continue;
                $base += (int) $it['unit_price'] * (int) $it['quantity'];
            }
            if ($base <= 0) return $summary;
            if ($discount->type === 'percent') {
                $discountAmount = (int) floor($base * ($discount->value / 10000));
            } else {
                $discountAmount = (int) min($discount->value, $base);
            }
        }

        if ($discount->max_discount) {
            $discountAmount = min($discountAmount, (int) $discount->max_discount);
        }

        $summary['discount'] = $discountAmount;
        $summary['total'] = max(0, $summary['subtotal'] + $summary['shipping'] + $summary['tax'] - $summary['discount']);
        return $summary;
    }
}
