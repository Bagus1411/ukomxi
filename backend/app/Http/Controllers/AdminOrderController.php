<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderPaymentEvent;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('per_page', 10);
        $perPage = max(5, min(50, $perPage));
        $page = (int) $request->query('page', 1);
        $status = $request->query('status');

        $q = Order::query()
            ->with(['user'])
            ->orderByDesc('id');

        if ($status) {
            $q->where('status', $status);
        }

        $paginator = $q->paginate($perPage, ['*'], 'page', $page);

        $orders = $paginator->getCollection()->map(function (Order $o) {
            return [
                'id' => $o->id,
                'created_at' => $o->created_at?->toIso8601String(),
                'status' => $o->status,
                'payment_status' => $o->payment_status,
                'total' => (int) $o->total,
                'customer' => [
                    'id' => $o->user?->id,
                    'name' => $o->user?->name,
                    'email' => $o->user?->email,
                ],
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

    public function show(Order $order)
    {
        // Important: size is a relation on OrderItem, not on Order
        $order->load(['items.product', 'items.variant', 'items.size', 'shippingAddress', 'user']);

        return response()->json([
            'id' => $order->id,
            'created_at' => $order->created_at?->toIso8601String(),
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'subtotal' => (int) $order->subtotal,
            'shipping_cost' => (int) $order->shipping_cost,
            'discount_total' => (int) ($order->discount_total ?? 0),
            'tax_total' => (int) ($order->tax_total ?? 0),
            'total' => (int) $order->total,
            'customer' => [
                'id' => $order->user?->id,
                'name' => $order->user?->name,
                'email' => $order->user?->email,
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
                return [
                    'product' => [
                        'id' => $it->product_id,
                        'name' => $it->product?->name,
                        'slug' => $it->product?->slug,
                    ],
                    'variant' => [
                        'id' => $it->product_variant_id,
                        'name' => $it->variant?->name,
                    ],
                    'size' => $it->size ? [
                        'id' => $it->size->id,
                        'name' => $it->size->name,
                    ] : null,
                    'quantity' => (int) $it->quantity,
                    'unit_price' => (int) $it->unit_price,
                    'total_price' => (int) $it->total_price,
                ];
            })->values(),
        ]);
    }

    public function updatePaymentStatus(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'required|string|in:unpaid,pending,paid',
            'note' => 'nullable|string|max:500',
        ]);

        $admin = Auth::guard('admin')->user();
        $from = $order->payment_status;
        $to = $data['status'];

        if ($from === $to) {
            return response()->json([
                'id' => $order->id,
                'payment_status' => $order->payment_status,
                'status' => $order->status,
                'unchanged' => true,
            ]);
        }

        // Basic transition rules (customize as needed)
        $allowed = [
            'unpaid' => ['pending', 'paid'],
            'pending' => ['paid'],
            'paid' => [],
        ];
        if (!in_array($to, $allowed[$from] ?? [])) {
            return response()->json([
                'message' => "Transisi tidak valid dari $from ke $to",
            ], 422);
        }

        $order->payment_status = $to;
        $order->payment_status_changed_at = now();
        if ($to === 'paid' && in_array($order->status, ['pending','processing'])) {
            $order->status = 'in_delivery';
        }
        $order->save();

        OrderPaymentEvent::create([
            'order_id' => $order->id,
            'admin_id' => $admin->id,
            'from_status' => $from,
            'to_status' => $to,
            'note' => $data['note'] ?? null,
        ]);

        return response()->json([
            'id' => $order->id,
            'payment_status' => $order->payment_status,
            'status' => $order->status,
            'changed_at' => $order->payment_status_changed_at?->toIso8601String(),
        ]);
    }

    /**
     * Mark order as delivered by admin.
     */
    public function deliver(Order $order)
    {
        if ($order->status === 'delivered') {
            return response()->json([
                'id' => $order->id,
                'status' => $order->status,
                'delivered_at' => $order->delivered_at?->toIso8601String(),
                'unchanged' => true,
            ]);
        }

        // Allow delivery from in_delivery or processing states
        if (!in_array($order->status, ['in_delivery', 'processing'])) {
            return response()->json([
                'message' => 'Order tidak dapat ditandai delivered dari status saat ini.'
            ], 422);
        }

        $order->status = 'delivered';
        $order->delivered_at = now();
        $order->save();

        return response()->json([
            'id' => $order->id,
            'status' => $order->status,
            'delivered_at' => $order->delivered_at?->toIso8601String(),
        ]);
    }
}
