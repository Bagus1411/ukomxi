<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Discount;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\DiscountService;
use App\Services\PricingService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CartController extends Controller
{
    public function __construct(
        private PricingService $pricing,
        private DiscountService $discounts,
    ) {}

    private function getOrCreateCart(Request $request): array
    {
        // New rule: guests cannot have carts. Require authenticated user.
        $user = $request->user();
        if (!$user) {
            abort(401, 'Login required');
        }
        // Prefer user's current cart; create if none exists
        $query = Cart::query()->where('user_id', $user->id);
        $cart = $query->first();
        if (!$cart) {
            $cart = Cart::create([
                'user_id' => $user->id,
                'session_id' => null,
                'status' => 'active',
            ]);
        }
        return [$cart, null];
    }

    public function show(Request $request)
    {
        // Guests see an empty cart
        if (!$request->user()) {
            return response()->json([
                'session_id' => null,
                'items' => [],
                // summarize expects a Collection; pass an empty collection for guests
                'summary' => $this->pricing->summarize(collect()),
            ]);
        }
        [$cart, $sessionId] = $this->getOrCreateCart($request);
        $items = $cart->items()->with(['product.images', 'variant', 'size'])->get()->map(function ($it) {
            $primary = optional($it->product->images)->firstWhere('is_primary', true) ?: optional($it->product->images)->first();
            return [
                'id' => $it->id,
                'product_id' => $it->product_id,
                'variant_id' => $it->product_variant_id,
                'size' => $it->size?->name,
                'quantity' => $it->quantity,
                'unit_price' => $it->unit_price,
                'total_price' => $it->total_price,
                'product' => [
                    'name' => $it->product->name,
                    'brand' => $it->product->brand,
                    'slug' => $it->product->slug,
                    'image' => $primary?->filename,
                ],
            ];
        });

    // Apply 11% tax on subtotal; shipping is determined at checkout stage (0 here)
    $summary = $this->pricing->summarize($items, 0, 11.0);

        $response = response()->json([
            'session_id' => $sessionId,
            'items' => $items,
            'summary' => $summary,
        ]);

        return $response;
    }

    public function addItem(Request $request)
    {
        if (!$request->user()) {
            return response()->json(['message' => 'Login required'], 401);
        }
        [$cart, $sessionId] = $this->getOrCreateCart($request);
        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'variant_id' => 'nullable|integer|exists:product_variants,id',
            'size_id' => 'nullable|integer|exists:sizes,id',
            'quantity' => 'nullable|integer|min:1',
        ]);
        $qty = (int) ($data['quantity'] ?? 1);
        $product = Product::findOrFail($data['product_id']);
        $variant = isset($data['variant_id']) ? ProductVariant::findOrFail($data['variant_id']) : null;

        $unit = $this->pricing->linePrice($product, $variant);

        // Determine available stock considering variant and/or size pivot
        $available = PHP_INT_MAX; // default unlimited unless constrained
        if ($variant) {
            $available = min($available, max(0, (int) $variant->stock));
        }
        if (isset($data['size_id'])) {
            $pivot = $product->sizes()->where('sizes.id', $data['size_id'])->first();
            if ($pivot) {
                $available = min($available, max(0, (int) $pivot->pivot->stock));
            }
        }

        $existing = $cart->items()->where('product_id', $product->id)
            ->when($variant, fn($q) => $q->where('product_variant_id', $variant->id))
            ->when(isset($data['size_id']), fn($q) => $q->where('size_id', $data['size_id']))
            ->first();
        $newQty = $qty + ($existing?->quantity ?? 0);
        if ($available !== PHP_INT_MAX && $newQty > $available) {
            return response()->json([
                'error' => 'stock_exceeded',
                'message' => 'Insufficient stock',
                'available' => $available,
                'requested' => $newQty,
                'current' => (int) ($existing?->quantity ?? 0),
            ], 422);
        }

        if ($existing) {
            $existing->quantity = $newQty;
            $existing->unit_price = $unit;
            $existing->total_price = $existing->quantity * $existing->unit_price;
            $existing->save();
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'product_variant_id' => $variant?->id,
                'size_id' => $data['size_id'] ?? null,
                'quantity' => $qty,
                'unit_price' => $unit,
                'total_price' => $qty * $unit,
            ]);
        }

        // Ensure cart is marked active when items are added/updated
        if ($cart->status !== 'active') {
            $cart->status = 'active';
            $cart->save();
        }

        return $this->show($request);
    }

    public function updateItem(Request $request, CartItem $item)
    {
        if (!$request->user()) {
            return response()->json(['message' => 'Login required'], 401);
        }
        // Authorize: ensure the item belongs to the authenticated user's cart
        $userCart = Cart::where('user_id', $request->user()->id)->first();
        if (!$userCart || $item->cart_id !== $userCart->id) {
            return response()->json(['message' => 'Not found'], 404);
        }
        $data = $request->validate([
            'quantity' => 'required|integer|min:0',
        ]);
        if ($data['quantity'] <= 0) {
            $item->delete();
            return $this->show($request);
        }

        // Check stock constraints when increasing quantity
        $product = $item->product;
        $variant = $item->variant;
        $available = PHP_INT_MAX;
        if ($variant) $available = min($available, max(0, (int) $variant->stock));
        if ($item->size_id) {
            $pivot = $product->sizes()->where('sizes.id', $item->size_id)->first();
            if ($pivot) $available = min($available, max(0, (int) $pivot->pivot->stock));
        }
        if ($available !== PHP_INT_MAX && $data['quantity'] > $available) {
            return response()->json([
                'error' => 'stock_exceeded',
                'message' => 'Insufficient stock',
                'available' => $available,
                'requested' => (int) $data['quantity'],
                'current' => (int) $item->quantity,
            ], 422);
        }

        $item->quantity = $data['quantity'];
        $item->total_price = $item->quantity * $item->unit_price;
        $item->save();
        return $this->show($request);
    }

    public function removeItem(Request $request, CartItem $item)
    {
        if (!$request->user()) {
            return response()->json(['message' => 'Login required'], 401);
        }
        // Authorize: ensure the item belongs to the authenticated user's cart
        $userCart = Cart::where('user_id', $request->user()->id)->first();
        if (!$userCart || $item->cart_id !== $userCart->id) {
            return response()->json(['message' => 'Not found'], 404);
        }
        $item->delete();
        return $this->show($request);
    }

    public function applyCoupon(Request $request)
    {
        if (!$request->user()) {
            return response()->json(['message' => 'Login required'], 401);
        }
        [$cart, $sessionId] = $this->getOrCreateCart($request);
        $data = $request->validate([
            'code' => 'required|string',
        ]);
        $discount = $this->discounts->findActiveByCode($data['code']);
        if (!$discount) return response()->json(['message' => 'Invalid or expired code'], 422);

        $items = $cart->items()->with(['product'])->get()->map(function ($it) {
            return [
                'product_id' => $it->product_id,
                'quantity' => $it->quantity,
                'unit_price' => $it->unit_price,
            ];
        });
        $summary = $this->pricing->summarize($items);
        $eligible = $this->discounts->eligibleProductIds($discount);
        $summary = $this->pricing->applyDiscount($summary, $discount, $items, $eligible);

        return response()->json([
            'session_id' => $sessionId,
            'summary' => $summary,
        ]);
    }
}
