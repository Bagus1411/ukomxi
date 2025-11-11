<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Services\PricingService;
use Illuminate\Http\Request;

class ShippingOptionController extends Controller
{
    public function __construct(private PricingService $pricing) {}

    public function index(Request $request)
    {
        // Build pricing context
        // Priority 1: explicit product params (Buy Now estimate)
        // Priority 2: current user's cart
        $items = collect();
        if ($request->filled('product_id')) {
            $qty = max(1, (int) $request->integer('qty', 1));
            $product = \App\Models\Product::with(['variants'])->find($request->integer('product_id'));
            if ($product) {
                $unitPrice = (int) $product->price;
                $variantId = $request->integer('variant_id');
                if ($variantId) {
                    $variant = $product->variants->firstWhere('id', $variantId);
                    if ($variant && $variant->price) {
                        $unitPrice = (int) $variant->price;
                    }
                }
                $items = collect([[
                    'product_id' => $product->id,
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                ]]);
            }
        }
        if ($items->isEmpty()) {
            $user = $request->user();
            if ($user) {
                $cart = Cart::where('user_id', $user->id)->first();
                if ($cart) {
                    $items = $cart->items()->get()->map(function ($it) {
                        return [
                            'product_id' => $it->product_id,
                            'quantity' => $it->quantity,
                            'unit_price' => $it->unit_price,
                        ];
                    });
                }
            }
        }

        // Compute base totals
        $taxRate = 11.0;
        $summary = $this->pricing->summarize($items, 0, $taxRate);
        $subtotal = (int) ($summary['subtotal'] ?? 0);
        $tax = (int) ($summary['tax'] ?? 0);
        $baseTotal = $subtotal + $tax; // treat "total" as subtotal+tax for percent rules

        // Load active options from DB, restricted to allowed codes
        $allowedCodes = ['standard','express','instant'];
        $dbOptions = \App\Models\ShippingOption::query()
            ->where('active', true)
            ->whereIn('code', $allowedCodes)
            ->get();
        $options = [];

        // Ensure standard/express/instant exist even if DB is empty
        $fallbacks = [
            'standard' => ['name' => 'Standard', 'eta_min' => 3, 'eta_max' => 5, 'rate_type' => 'percent', 'rate' => 100], // 1%
            'express' => ['name' => 'Express', 'eta_min' => 1, 'eta_max' => 2, 'rate_type' => 'percent', 'rate' => 200], // 2%
            'instant' => ['name' => 'Instant', 'eta_min' => 1, 'eta_max' => 1, 'rate_type' => 'percent', 'rate' => 400], // 4%
        ];

        if ($dbOptions->isEmpty()) {
            foreach ($fallbacks as $code => $fo) {
                $cost = 0;
                if ($code === 'standard') {
                    $cost = $subtotal >= 3_000_000 ? 0 : (int) round($subtotal * 0.01);
                } else {
                    $cost = (int) round($baseTotal * ($fo['rate'] / 10000));
                }
                $options[] = [
                    'code' => $code,
                    'name' => $fo['name'],
                    'cost' => $cost,
                    'eta_min' => $fo['eta_min'],
                    'eta_max' => $fo['eta_max'],
                ];
            }
        } else {
            foreach ($dbOptions as $opt) {
                $cost = 0;
                if ($opt->code === 'standard') {
                    $cost = $subtotal >= 3_000_000 ? 0 : (int) round($subtotal * 0.01);
                } elseif ($opt->rate_type === 'percent') {
                    $cost = (int) round($baseTotal * ($opt->rate / 10000));
                } else { // fixed
                    $cost = (int) $opt->cost;
                }
                $options[] = [
                    'code' => $opt->code,
                    'name' => $opt->name,
                    'cost' => $cost,
                    'eta_min' => (int) $opt->eta_min,
                    'eta_max' => (int) $opt->eta_max,
                ];
            }
        }

        return response()->json([
            'options' => $options,
        ]);
    }
}
