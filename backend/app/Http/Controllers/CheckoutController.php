<?php

namespace App\Http\Controllers;

use App\Models\Address;
use App\Models\Cart;
use App\Models\Discount;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\DiscountService;
use App\Services\PricingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CheckoutController extends Controller
{
    public function __construct(
        private PricingService $pricing,
        private DiscountService $discounts,
    ) {}

    private function getCartFor(Request $request): Cart
    {
        // Guests cannot checkout. Require authenticated user.
        $user = $request->user();
        if (!$user) abort(401, 'Login required');
        $cart = Cart::query()
            ->where('user_id', $user->id)
            ->with(['items'])
            ->first();
        // Gracefully handle missing / empty cart instead of throwing ModelNotFoundException
        if (!$cart) {
            // Create an empty active cart automatically (user might not have opened cart page yet)
            $cart = Cart::create([
                'user_id' => $user->id,
                'session_id' => null,
                'status' => 'active',
            ])->load('items');
        }
        if ($cart->items->isEmpty()) {
            abort(422, 'Cart is empty');
        }
        return $cart;
    }

    public function checkout(Request $request)
    {
        $data = $request->validate([
            'shipping_address_id' => 'nullable|integer|exists:addresses,id',
            'shipping' => 'nullable|array',
            'shipping.name' => 'nullable|string',
            'shipping.phone' => 'nullable|string',
            'shipping.line1' => 'required_without:shipping_address_id|string',
            'shipping.line2' => 'nullable|string',
            'shipping.city' => 'required_without:shipping_address_id|string',
            'shipping.state' => 'nullable|string',
            'shipping.postal_code' => 'nullable|string',
            'shipping.country' => 'nullable|string',
            'discount_code' => 'nullable|string',
            // shipping cost is derived server-side; ignore passed cost
            // restrict to three allowed methods
            'shipping_method_code' => 'nullable|string|in:standard,express,instant',
        ]);

        $cart = $this->getCartFor($request);

        return DB::transaction(function () use ($request, $cart, $data) {
            // Build items
            $items = $cart->items()->with(['product', 'variant'])->get()->map(function ($it) {
                return [
                    'product_id' => $it->product_id,
                    'variant_id' => $it->product_variant_id,
                    'quantity' => $it->quantity,
                    'unit_price' => $it->unit_price,
                ];
            });
            // Force 11% tax rate on subtotal
            $taxRate = 11.0;
            // Compute shipping cost server-side based on method and subtotal+tax
            $preShipSummary = $this->pricing->summarize($items, 0, $taxRate);
            $baseTotalForShipping = $preShipSummary['subtotal'] + $preShipSummary['tax']; // "total" before shipping/discounts
            $method = $data['shipping_method_code'] ?? 'standard';
            $shippingCost = 0;
            if ($method === 'express') {
                $shippingCost = (int) round($baseTotalForShipping * 0.02); // 2%
            } elseif ($method === 'instant') {
                $shippingCost = (int) round($baseTotalForShipping * 0.04); // 4%
            } else { // standard default
                // free if subtotal >= 3,000,000 else 1% of subtotal
                $shippingCost = $preShipSummary['subtotal'] >= 3_000_000 ? 0 : (int) round($preShipSummary['subtotal'] * 0.01);
            }
            $summary = $this->pricing->summarize($items, $shippingCost, $taxRate);

            // Discount
            $discount = null;
            if (!empty($data['discount_code'])) {
                $discount = $this->discounts->findActiveByCode($data['discount_code']);
                if ($discount) {
                    $eligible = $this->discounts->eligibleProductIds($discount);
                    $summary = $this->pricing->applyDiscount($summary, $discount, $items, $eligible);
                }
            }

            // summary already includes shippingCost and taxRate

            // Create or reuse address
            $user = $request->user();
            $addressId = null;
            if ($user) {
                // Prefer existing address when provided
                if (!empty($data['shipping_address_id'])) {
                    $addr = Address::where('id', $data['shipping_address_id'])
                        ->where('user_id', $user->id)
                        ->firstOrFail();
                    $addressId = $addr->id;
                } elseif (!empty($data['shipping'])) {
                    $addr = Address::create([
                        'user_id' => $user->id,
                        'label' => $data['shipping']['name'] ?? 'Shipping',
                        'name' => $data['shipping']['name'] ?? null,
                        'phone' => $data['shipping']['phone'] ?? null,
                        'line1' => $data['shipping']['line1'] ?? '',
                        'line2' => $data['shipping']['line2'] ?? null,
                        'city' => $data['shipping']['city'] ?? '',
                        'state' => $data['shipping']['state'] ?? null,
                        'postal_code' => $data['shipping']['postal_code'] ?? null,
                        'country' => $data['shipping']['country'] ?? 'ID',
                        'is_default' => false,
                    ]);
                    $addressId = $addr->id;
                }
            }

            // Create order
            // Loyalty discount: if user has >=5 delivered orders, apply extra 5% off subtotal (after coupon discount)
            $loyaltyDiscount = 0;
            if ($user) {
                $deliveredCount = Order::where('user_id', $user->id)->where('status', 'delivered')->count();
                if ($deliveredCount >= 5) {
                    // 5% of subtotal limited so not exceeding subtotal - existing discount
                    $base = max(0, $summary['subtotal'] - $summary['discount']);
                    $loyaltyDiscount = (int) floor($base * 0.05);
                }
            }
            if ($loyaltyDiscount > 0) {
                $summary['discount'] += $loyaltyDiscount;
                $summary['total'] = max(0, $summary['subtotal'] + $summary['shipping'] + $summary['tax'] - $summary['discount']);
            }

            // Midtrans fee calculation (configurable). For now: percentage 2.5% OR minimum flat 4000 IDR.
            $feePercent = (float) (config('services.midtrans.fee_percent', 2.5));
            $feeFlat = (int) (config('services.midtrans.fee_flat', 4000));
            $computedFee = (int) round($summary['total'] * ($feePercent / 100));
            if ($computedFee < $feeFlat) { $computedFee = $feeFlat; }
            $grandTotal = $summary['total'] + $computedFee;

            // Ensure the summary we pass to Midtrans includes fee and grand total
            $summary['midtrans_fee'] = $computedFee;
            $summary['grand_total'] = $grandTotal;

            $order = Order::create([
                'user_id' => $user?->id,
                'shipping_address_id' => $addressId,
                'status' => 'pending',
                'subtotal' => $summary['subtotal'],
                'shipping_cost' => $summary['shipping'],
                'discount_total' => $summary['discount'],
                'tax_total' => $summary['tax'],
                'tax_rate' => $taxRate,
                'total' => $summary['total'],
                'midtrans_fee' => $computedFee,
                'grand_total' => $grandTotal,
                'payment_status' => 'pending',
            ]);

            // Persist shipping method meta if provided
            if (!empty($data['shipping_method_code'])) {
                $order->shipping_method_code = $data['shipping_method_code'];
                // Estimate ETA heuristic per method: instant(1), express(1-2), standard(3-5)
                if ($data['shipping_method_code'] === 'instant') {
                    $order->shipping_eta_min = 1; $order->shipping_eta_max = 1;
                } elseif ($data['shipping_method_code'] === 'express') {
                    $order->shipping_eta_min = 1; $order->shipping_eta_max = 2;
                } else { // standard / default
                    $order->shipping_eta_min = 3; $order->shipping_eta_max = 5;
                }
                $order->save();
            }

            // Order items and stock decrement with atomic guards
            foreach ($cart->items as $ci) {
                // Atomically decrement variant stock if applicable
                if ($ci->product_variant_id) {
                    $affected = \DB::table('product_variants')
                        ->where('id', $ci->product_variant_id)
                        ->where('stock', '>=', $ci->quantity)
                        ->update(['stock' => \DB::raw('stock - '.(int)$ci->quantity)]);
                    if ($affected === 0) {
                        return response()->json([
                            'error' => 'out_of_stock',
                            'message' => 'Stok varian tidak cukup',
                            'type' => 'variant',
                            'product_id' => $ci->product_id,
                            'variant_id' => $ci->product_variant_id,
                            'requested' => (int) $ci->quantity,
                        ], 422);
                    }
                }
                // Atomically decrement size pivot stock if applicable
                if ($ci->size_id) {
                    $affected = \DB::table('product_size')
                        ->where('product_id', $ci->product_id)
                        ->where('size_id', $ci->size_id)
                        ->where('stock', '>=', $ci->quantity)
                        ->update(['stock' => \DB::raw('stock - '.(int)$ci->quantity)]);
                    if ($affected === 0) {
                        return response()->json([
                            'error' => 'out_of_stock',
                            'message' => 'Stok ukuran tidak cukup',
                            'type' => 'size',
                            'product_id' => $ci->product_id,
                            'size_id' => $ci->size_id,
                            'requested' => (int) $ci->quantity,
                        ], 422);
                    }
                }

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $ci->product_id,
                    'product_variant_id' => $ci->product_variant_id,
                    'size_id' => $ci->size_id,
                    'quantity' => $ci->quantity,
                    'unit_price' => $ci->unit_price,
                    'total_price' => $ci->total_price,
                ]);
            }

            // Discount redemption record
            if ($discount && !empty($data['discount_code'])) {
                \App\Models\DiscountRedemption::create([
                    'discount_id' => $discount->id,
                    'user_id' => $user?->id,
                    'order_id' => $order->id,
                    'code' => $data['discount_code'],
                    'amount_applied' => $summary['discount'],
                    'redeemed_at' => now(),
                ]);
            }

            // Create Midtrans Snap transaction with simple retry (max 2 attempts)
            $snap = null;
            $paymentDebug = [
                'midtrans_key_present' => (bool) config('services.midtrans.server_key'),
                'attempts' => 0,
            ];
            $paymentError = null;
            if (config('services.midtrans.server_key')) {
                for ($i = 0; $i < 2; $i++) {
                    $paymentDebug['attempts'] = $i + 1;
                    try {
                        $snap = app(\App\Services\MidtransService::class)->createSnap($order, $summary, $data, $user);
                        if (!empty($snap['token']) || !empty($snap['redirect_url'])) {
                            $order->payment_provider = 'midtrans';
                            $order->payment_token = $snap['token'] ?? null;
                            $order->payment_redirect_url = $snap['redirect_url'] ?? null;
                            $order->payment_reference = $snap['order_id'] ?? null;
                            $order->save();
                            break; // success
                        }
                        // Missing token -> set error but allow retry
                        $paymentError = 'missing_token';
                    } catch (\Throwable $e) {
                        \Log::warning('Midtrans createSnap failed (attempt '.($i+1).'): '.$e->getMessage());
                        $paymentError = 'midtrans_failed';
                    }
                }
                $paymentDebug['snap'] = $snap['debug'] ?? null;
                if (!$order->payment_token && !$paymentError) {
                    // After attempts still no token but no exception recorded
                    $paymentError = 'missing_token';
                }
            }

            // Clear cart ONLY if we successfully obtained a payment token OR Midtrans is disabled
            if (!$paymentError || !$paymentDebug['midtrans_key_present']) {
                $cart->items()->delete();
                $cart->status = 'checked_out';
                $cart->save();
            } else {
                // Keep cart active so user can retry
                $paymentDebug['cart_preserved'] = true;
            }

            return response()->json([
                'order_id' => $order->id,
                'status' => $order->status,
                'subtotal' => $order->subtotal,
                'shipping_cost' => $order->shipping_cost,
                'discount_total' => $order->discount_total,
                'tax_total' => $order->tax_total,
                'total' => $order->total,
                'midtrans_fee' => $order->midtrans_fee,
                'grand_total' => $order->grand_total,
                'payment' => [
                    'provider' => $order->payment_provider,
                    'snap_token' => $order->payment_token,
                    'redirect_url' => $order->payment_redirect_url,
                ],
                'payment_error' => $paymentError,
                'payment_debug' => $paymentDebug,
            ], 201);
        });
    }

    // Dev helper: mark order as paid (to explore order history, reviews, etc.)
    public function simulatePaid(Request $request, Order $order)
    {
        abort_if($request->user()->id !== $order->user_id, 403);
        $order->payment_status = 'paid';
        $order->status = 'processing';
        $order->save();
        return response()->json(['status' => 'ok']);
    }

    /**
     * Direct checkout for a single product (Buy Now) without requiring the item
     * to be pre-added to the persistent cart. Creates a transient cart context
     * only for pricing, then produces an order + Midtrans token.
     */
    public function directCheckout(Request $request)
    {
        $user = $request->user();
        abort_unless($user, 401, 'Login required');

        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'variant_id' => 'nullable|integer|exists:product_variants,id',
            // Treat size_id as optional integer; association is checked at UI level
            'size_id' => 'nullable|integer',
            'quantity' => 'nullable|integer|min:1|max:10',
            // optional shipping address reuse or inline shipping address object
            'shipping_address_id' => 'nullable|integer|exists:addresses,id',
            'shipping' => 'nullable|array',
            'shipping.name' => 'nullable|string',
            'shipping.phone' => 'nullable|string',
            // Only required if the shipping array is provided; otherwise we'll fallback to default address
            'shipping.line1' => 'required_with:shipping|string',
            'shipping.line2' => 'nullable|string',
            'shipping.city' => 'required_with:shipping|string',
            'shipping.state' => 'nullable|string',
            'shipping.postal_code' => 'nullable|string',
            'shipping.country' => 'nullable|string',
            'shipping_method_code' => 'nullable|string',
        ]);

        $product = Product::with(['variants'])->findOrFail($data['product_id']);
        $qty = (int)($data['quantity'] ?? 1);
        $variantId = $data['variant_id'] ?? null;

        // Determine unit price: variant price fallback to product price
        $unitPrice = (int) $product->price;
        if ($variantId) {
            $variant = $product->variants->firstWhere('id', $variantId);
            if ($variant && $variant->price) {
                $unitPrice = (int) $variant->price;
            }
        }

        $items = [[
            'product_id' => $product->id,
            'variant_id' => $variantId,
            'quantity' => $qty,
            'unit_price' => $unitPrice,
        ]];

        $taxRate = 11.0;
        // Basic shipping selection computed server-side using requested method
        $shippingMethod = $data['shipping_method_code'] ?? 'standard';
        $subtotal = $unitPrice * $qty;
        $taxAmount = (int) round($subtotal * ($taxRate / 100));
        $baseTotalForShipping = $subtotal + $taxAmount; // treat "total" as subtotal+tax before shipping & discounts
        $shippingCost = 0;
        if ($shippingMethod === 'express') {
            $shippingCost = (int) round($baseTotalForShipping * 0.02);
        } elseif ($shippingMethod === 'instant') {
            $shippingCost = (int) round($baseTotalForShipping * 0.04);
        } else { // standard default
            $shippingCost = $subtotal >= 3_000_000 ? 0 : (int) round($subtotal * 0.01);
        }

        // summarize() expects a Collection
        $summary = $this->pricing->summarize(collect($items), $shippingCost, $taxRate);

    return DB::transaction(function () use ($request, $data, $summary, $items, $user, $shippingMethod) {
            // Create / reuse shipping address
            $addressId = null;
            $shipForGateway = null;
            if (!empty($data['shipping_address_id'])) {
                $addr = Address::where('id', $data['shipping_address_id'])
                    ->where('user_id', $user->id)
                    ->firstOrFail();
                $addressId = $addr->id;
                $shipForGateway = [
                    'name' => $addr->name ?? $addr->label,
                    'phone' => $addr->phone,
                    'line1' => $addr->line1,
                    'line2' => $addr->line2,
                    'city' => $addr->city,
                    'state' => $addr->state,
                    'postal_code' => $addr->postal_code,
                    'country' => $addr->country ?? 'ID',
                ];
            } elseif (!empty($data['shipping'])) {
                $addr = Address::create([
                    'user_id' => $user->id,
                    'label' => $data['shipping']['name'] ?? 'Shipping',
                    'name' => $data['shipping']['name'] ?? null,
                    'phone' => $data['shipping']['phone'] ?? null,
                    'line1' => $data['shipping']['line1'] ?? '',
                    'line2' => $data['shipping']['line2'] ?? null,
                    'city' => $data['shipping']['city'] ?? '',
                    'state' => $data['shipping']['state'] ?? null,
                    'postal_code' => $data['shipping']['postal_code'] ?? null,
                    'country' => $data['shipping']['country'] ?? 'ID',
                    'is_default' => false,
                ]);
                $addressId = $addr->id;
                $shipForGateway = $data['shipping'];
            } else {
                // fallback to user's default address if exists
                $addr = $user->addresses()->orderByDesc('is_default')->first();
                if ($addr) {
                    $addressId = $addr->id;
                    $shipForGateway = [
                        'name' => $addr->name ?? $addr->label,
                        'phone' => $addr->phone,
                        'line1' => $addr->line1,
                        'line2' => $addr->line2,
                        'city' => $addr->city,
                        'state' => $addr->state,
                        'postal_code' => $addr->postal_code,
                        'country' => $addr->country ?? 'ID',
                    ];
                }
            }

            // Midtrans fee (same logic as cart checkout)
            $feePercent = (float) (config('services.midtrans.fee_percent', 2.5));
            $feeFlat = (int) (config('services.midtrans.fee_flat', 4000));
            $computedFee = (int) round($summary['total'] * ($feePercent / 100));
            if ($computedFee < $feeFlat) { $computedFee = $feeFlat; }
            $grandTotal = $summary['total'] + $computedFee;

            $order = Order::create([
                'user_id' => $user->id,
                'shipping_address_id' => $addressId,
                'status' => 'pending',
                'subtotal' => $summary['subtotal'],
                'shipping_cost' => $summary['shipping'],
                'discount_total' => $summary['discount'],
                'tax_total' => $summary['tax'],
                'tax_rate' => 11.0,
                'total' => $summary['total'],
                'midtrans_fee' => $computedFee,
                'grand_total' => $grandTotal,
                'payment_status' => 'pending',
                'shipping_method_code' => $shippingMethod,
            ]);
            // Set ETAs
            if ($shippingMethod === 'express') { $order->shipping_eta_min = 1; $order->shipping_eta_max = 2; }
            elseif ($shippingMethod === 'instant') { $order->shipping_eta_min = 1; $order->shipping_eta_max = 1; }
            else { $order->shipping_eta_min = 3; $order->shipping_eta_max = 5; }
            $order->save();

            foreach ($items as $it) {
                // Atomic stock decrements before creating order item
                if ($it['variant_id']) {
                    $affected = \DB::table('product_variants')
                        ->where('id', $it['variant_id'])
                        ->where('stock', '>=', $it['quantity'])
                        ->update(['stock' => \DB::raw('stock - '.(int)$it['quantity'])]);
                    if ($affected === 0) {
                        return response()->json([
                            'error' => 'out_of_stock',
                            'message' => 'Stok varian tidak cukup',
                            'type' => 'variant',
                            'product_id' => $it['product_id'],
                            'variant_id' => $it['variant_id'],
                            'requested' => (int) $it['quantity'],
                        ], 422);
                    }
                }
                if (!empty($data['size_id'])) {
                    $affected = \DB::table('product_size')
                        ->where('product_id', $it['product_id'])
                        ->where('size_id', $data['size_id'])
                        ->where('stock', '>=', $it['quantity'])
                        ->update(['stock' => \DB::raw('stock - '.(int)$it['quantity'])]);
                    if ($affected === 0) {
                        return response()->json([
                            'error' => 'out_of_stock',
                            'message' => 'Stok ukuran tidak cukup',
                            'type' => 'size',
                            'product_id' => $it['product_id'],
                            'size_id' => $data['size_id'],
                            'requested' => (int) $it['quantity'],
                        ], 422);
                    }
                }

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $it['product_id'],
                    'product_variant_id' => $it['variant_id'],
                    'size_id' => $data['size_id'] ?? null,
                    'quantity' => $it['quantity'],
                    'unit_price' => $it['unit_price'],
                    'total_price' => $it['unit_price'] * $it['quantity'],
                ]);
            }

            // Ensure summary passed to Midtrans includes fee and grand total
            $summary['midtrans_fee'] = $computedFee;
            $summary['grand_total'] = $grandTotal;

            // Midtrans with retry
            $snap = null; $paymentDebug = [ 'midtrans_key_present' => (bool) config('services.midtrans.server_key'), 'attempts' => 0 ];
            $paymentError = null;
            if (config('services.midtrans.server_key')) {
                for ($i = 0; $i < 2; $i++) {
                    $paymentDebug['attempts'] = $i + 1;
                    try {
                        $snap = app(\App\Services\MidtransService::class)->createSnap($order, $summary, ['shipping' => $shipForGateway ?? []], $user);
                        if (!empty($snap['token']) || !empty($snap['redirect_url'])) {
                            $order->payment_provider = 'midtrans';
                            $order->payment_token = $snap['token'] ?? null;
                            $order->payment_redirect_url = $snap['redirect_url'] ?? null;
                            $order->payment_reference = $snap['order_id'] ?? null;
                            $order->save();
                            break; // success
                        }
                        $paymentError = 'missing_token';
                    } catch (\Throwable $e) {
                        \Log::warning('Midtrans directCheckout failed (attempt '.($i+1).'): '.$e->getMessage());
                        $paymentError = 'midtrans_failed';
                    }
                }
                $paymentDebug['snap'] = $snap['debug'] ?? null;
                if (!$order->payment_token && !$paymentError) {
                    $paymentError = 'missing_token';
                }
            }

            return response()->json([
                'order_id' => $order->id,
                'status' => $order->status,
                'subtotal' => $order->subtotal,
                'shipping_cost' => $order->shipping_cost,
                'discount_total' => $order->discount_total,
                'tax_total' => $order->tax_total,
                'total' => $order->total,
                'midtrans_fee' => $order->midtrans_fee,
                'grand_total' => $order->grand_total,
                'payment' => [
                    'provider' => $order->payment_provider,
                    'snap_token' => $order->payment_token,
                    'redirect_url' => $order->payment_redirect_url,
                ],
                'payment_error' => $paymentError,
                'payment_debug' => $paymentDebug,
            ], 201);
        });
    }
}
