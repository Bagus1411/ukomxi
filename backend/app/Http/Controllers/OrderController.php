<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $perPage = (int) $request->query('per_page', 10);
        $perPage = max(5, min(30, $perPage));
        $page = (int) $request->query('page', 1);

        $paginator = Order::query()
            ->where('user_id', $user->id)
            ->with(['items.product.images', 'items.variant.images'])
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', $page);

        $orders = $paginator->getCollection()->map(function ($o) {
            return [
                'id' => $o->id,
                'created_at' => $o->created_at?->toIso8601String(),
                'status' => $o->status,
                'subtotal' => (int) $o->subtotal,
                'shipping_cost' => (int) $o->shipping_cost,
                'discount_total' => (int) ($o->discount_total ?? 0),
                'tax_total' => (int) ($o->tax_total ?? 0),
                'tax_rate' => (float) ($o->tax_rate ?? 11.0),
                'shipping_method_code' => $o->shipping_method_code,
                'shipping_eta_min' => $o->shipping_eta_min,
                'shipping_eta_max' => $o->shipping_eta_max,
                'total' => (int) $o->total,
                'midtrans_fee' => (int) ($o->midtrans_fee ?? 0),
                'grand_total' => (int) (($o->grand_total ?? 0) ?: (($o->total ?? 0) + ($o->midtrans_fee ?? 0))),
                'payment_status' => $o->payment_status,
                'items' => $o->items->map(function ($it) {
                    $variantPrimary = $it->variant?->images?->firstWhere('is_primary', true) ?? $it->variant?->images?->first();
                    $productPrimary = $it->product?->images?->firstWhere('is_primary', true) ?? $it->product?->images?->first();
                    $image = $variantPrimary?->filename ?? $productPrimary?->filename;
                    return [
                        'product_id' => $it->product_id,
                        'product_name' => $it->product?->name,
                        'product_slug' => $it->product?->slug,
                        'variant_id' => $it->product_variant_id,
                        'variant_name' => $it->variant?->name,
                        'image' => $image,
                        'quantity' => (int) $it->quantity,
                        'unit_price' => (int) $it->unit_price,
                        'total_price' => (int) $it->total_price,
                    ];
                }),
            ];
        })->values();

        return response()->json([
            'orders' => $orders,
            'meta' => [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function show(Request $request, Order $order)
    {
        $user = $request->user();
        if ($order->user_id !== $user->id) {
            abort(404);
        }

        $order->load(['items.product.images', 'items.variant.images', 'shippingAddress']);

        $data = [
            'id' => $order->id,
            'created_at' => $order->created_at?->toIso8601String(),
            'status' => $order->status,
            'subtotal' => (int) $order->subtotal,
            'shipping_cost' => (int) $order->shipping_cost,
            'discount_total' => (int) ($order->discount_total ?? 0),
            'tax_total' => (int) ($order->tax_total ?? 0),
            'total' => (int) $order->total,
            'tax_rate' => (float) ($order->tax_rate ?? 11.0),
            'midtrans_fee' => (int) ($order->midtrans_fee ?? 0),
            'grand_total' => (int) (($order->grand_total ?? 0) ?: (($order->total ?? 0) + ($order->midtrans_fee ?? 0))),
            'shipping_method_code' => $order->shipping_method_code,
            'shipping_eta_min' => $order->shipping_eta_min,
            'shipping_eta_max' => $order->shipping_eta_max,
            'payment_status' => $order->payment_status,
            'payment' => [
                'provider' => $order->payment_provider,
                'snap_token' => $order->payment_token,
                'redirect_url' => $order->payment_redirect_url,
            ],
            'shipping_address' => $order->shippingAddress ? [
                'name' => $order->shippingAddress->name,
                'phone' => $order->shippingAddress->phone,
                'line1' => $order->shippingAddress->line1,
                'line2' => $order->shippingAddress->line2,
                'city' => $order->shippingAddress->city,
                'state' => $order->shippingAddress->state,
                'postal_code' => $order->shippingAddress->postal_code,
                'country' => $order->shippingAddress->country,
            ] : null,
            'items' => $order->items->map(function ($it) {
                $variantPrimary = $it->variant?->images?->firstWhere('is_primary', true) ?? $it->variant?->images?->first();
                $productPrimary = $it->product?->images?->firstWhere('is_primary', true) ?? $it->product?->images?->first();
                $image = $variantPrimary?->filename ?? $productPrimary?->filename;
                return [
                    'product_id' => $it->product_id,
                    'product_name' => $it->product?->name,
                    'product_slug' => $it->product?->slug,
                    'variant_id' => $it->product_variant_id,
                    'variant_name' => $it->variant?->name,
                    'image' => $image,
                    'quantity' => (int) $it->quantity,
                    'unit_price' => (int) $it->unit_price,
                    'total_price' => (int) $it->total_price,
                ];
            }),
        ];

        return response()->json($data);
    }

    public function updatePaymentStatus(Request $request, Order $order)
    {
        $user = $request->user();
        abort_if($order->user_id !== $user?->id, 404);

        $data = $request->validate([
            'status' => 'required|string|in:pending,paid',
        ]);

        // Map incoming status from payment gateway simulation to our own semantics
        // paid   -> mark payment as paid and move order status to in_delivery
        // pending-> treat as unpaid (user hasn't completed), keep order pending
        if ($data['status'] === 'paid') {
            $order->payment_status = 'paid';
            if (in_array($order->status, ['pending', 'processing'])) {
                $order->status = 'in_delivery';
            }
        } else { // 'pending'
            $order->payment_status = 'unpaid';
            if ($order->status === 'in_delivery') {
                // do not downgrade shipping status if it already moved forward
            } else {
                $order->status = 'pending';
            }
        }
        // ensure grand_total is synced if legacy orders missing value
        if (($order->grand_total ?? 0) <= 0) {
            $order->grand_total = (int) (($order->total ?? 0) + ($order->midtrans_fee ?? 0));
        }
        $order->save();

        return response()->json([
            'payment_status' => $order->payment_status,
            'status' => $order->status,
        ]);
    }

    /**
     * User confirms the order is delivered/finished.
     */
    public function complete(Request $request, Order $order)
    {
        $user = $request->user();
        abort_if($order->user_id !== $user?->id, 404);

        if (!in_array($order->status, ['in_delivery', 'processing'])) {
            return response()->json(['message' => 'Order belum dalam pengiriman'], 422);
        }

        $order->status = 'delivered';
        if (\Schema::hasColumn('orders', 'delivered_at')) {
            $order->delivered_at = now();
        }
        $order->save();

        return response()->json([
            'status' => $order->status,
            'delivered_at' => $order->delivered_at ?? null,
        ]);
    }

    /**
     * Ensure an order has a valid Midtrans Snap token and return it so the client
     * can open the payment popup from the order details modal. Regenerates token
     * if missing or expired (best-effort; Midtrans will signal errors if invalid).
     */
    public function initiatePayment(Request $request, Order $order)
    {
        $user = $request->user();
        abort_if($order->user_id !== $user?->id, 404);

        // Build a minimal summary payload compatible with MidtransService
        $summary = [
            'subtotal' => (int) $order->subtotal,
            'shipping' => (int) $order->shipping_cost,
            'discount' => (int) ($order->discount_total ?? 0),
            'tax' => (int) ($order->tax_total ?? 0),
            'total' => (int) $order->total,
            'midtrans_fee' => (int) ($order->midtrans_fee ?? 0),
            'grand_total' => (int) (($order->grand_total ?? 0) ?: (($order->total ?? 0) + ($order->midtrans_fee ?? 0))),
        ];

        $shipping = null;
        if ($order->shippingAddress) {
            $shipping = [
                'name' => $order->shippingAddress->name ?? $order->shippingAddress->label,
                'phone' => $order->shippingAddress->phone,
                'line1' => $order->shippingAddress->line1,
                'line2' => $order->shippingAddress->line2,
                'city' => $order->shippingAddress->city,
                'state' => $order->shippingAddress->state,
                'postal_code' => $order->shippingAddress->postal_code,
                'country' => $order->shippingAddress->country ?? 'ID',
            ];
        }

        try {
            if (config('services.midtrans.server_key')) {
                $snap = app(\App\Services\MidtransService::class)
                    ->createSnap($order, $summary, ['shipping' => $shipping], $user);
                if (!empty($snap['token']) || !empty($snap['redirect_url'])) {
                    $order->payment_provider = 'midtrans';
                    $order->payment_token = $snap['token'] ?? null;
                    $order->payment_redirect_url = $snap['redirect_url'] ?? null;
                    $order->payment_reference = $snap['order_id'] ?? $order->payment_reference;
                    $order->save();
                }
                return response()->json([
                    'payment' => [
                        'provider' => 'midtrans',
                        'snap_token' => $order->payment_token,
                        'redirect_url' => $order->payment_redirect_url,
                    ],
                ]);
            }
        } catch (\Throwable $e) {
            \Log::warning('Midtrans initiatePayment failed: '.$e->getMessage());
        }

        return response()->json([
            'payment' => [
                'provider' => $order->payment_provider,
                'snap_token' => $order->payment_token,
                'redirect_url' => $order->payment_redirect_url,
            ],
        ]);
    }
}
