<?php

namespace App\Http\Controllers;

use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function purchaseStatus(Request $request, string $slug)
    {
        $user = $request->user();
        $product = Product::where('slug', $slug)->firstOrFail();
        if (!$user) {
            return response()->json(['purchased' => false, 'can_review' => false, 'has_review' => false]);
        }

        // Has any order item for product
        $purchased = \App\Models\OrderItem::whereHas('order', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->where('product_id', $product->id)
            ->exists();

        // Eligible only if there's a PAID order item
        $paid = \App\Models\OrderItem::whereHas('order', function ($q) use ($user) {
                $q->where('user_id', $user->id)->where('payment_status', 'paid');
            })
            ->where('product_id', $product->id)
            ->exists();

        $existing = Review::where('user_id', $user->id)->where('product_id', $product->id)->first();

        return response()->json([
            'purchased' => (bool) $purchased,
            'can_review' => $paid,
            'has_review' => (bool) $existing,
            'review' => $existing ? [
                'id' => $existing->id,
                'rating' => (int)$existing->rating,
                'comment' => (string)($existing->body ?? ''),
            ] : null,
        ]);
    }
    public function indexByProduct(string $slug)
    {
        $product = Product::where('slug', $slug)->firstOrFail();
        $reviews = Review::with('user')
            ->where('product_id', $product->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn($r) => [
                'id' => $r->id,
                'rating' => (int) $r->rating,
                'comment' => (string) ($r->body ?? ''),
                'user' => [
                    'name' => $r->user?->name ?? 'User',
                    'avatar' => $r->user?->avatar,
                ],
                'created_at' => $r->created_at?->toIso8601String(),
            ]);
        return response()->json(['items' => $reviews]);
    }

    public function storeForProduct(Request $request, string $slug)
    {
        $user = $request->user();
        $product = Product::where('slug', $slug)->firstOrFail();

        $data = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:2000',
        ]);

        // Eligibility rule (revised): Only when payment_status='paid'.
        // (Simpler & matches requirement: pending => cannot review.)
        $eligibleOrderItem = OrderItem::whereHas('order', function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->where('payment_status', 'paid');
            })
            ->where('product_id', $product->id)
            ->first();

        if (!$eligibleOrderItem) {
            return response()->json(['message' => 'Order for this product is not paid yet. Review allowed only after payment confirmed.'], 403);
        }

        // Enforce single review per user per product: upsert semantics
        $existing = Review::where('user_id', $user->id)->where('product_id', $product->id)->first();
        if ($existing) {
            $existing->rating = $data['rating'];
            $existing->body = $data['comment'] ?? null;
            $existing->save();
            $review = $existing; // respond with updated review
        } else {
            $review = Review::create([
                'user_id' => $user->id,
                'product_id' => $product->id,
                'rating' => $data['rating'],
                'body' => $data['comment'] ?? null,
            ]);
        }

        $payload = [
            'id' => $review->id,
            'rating' => (int) $review->rating,
            'comment' => (string) ($review->body ?? ''),
            'user' => [
                'name' => $user->name,
                'avatar' => $user->avatar ?? null,
            ],
            'created_at' => $review->created_at?->toIso8601String(),
            'updated' => $existing ? true : false,
        ];
        return response()->json($payload, $existing ? 200 : 201);
    }
}
