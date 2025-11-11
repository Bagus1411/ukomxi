<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Wishlist;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $items = Wishlist::with(['product.images'])
            ->where('user_id', $user->id)
            ->get()
            ->map(function ($w) {
                $p = $w->product;
                $primary = $p->images->firstWhere('is_primary', true) ?? $p->images->first();
                return [
                    'product_id' => $p->id,
                    'brand' => $p->brand,
                    'name' => $p->name,
                    'slug' => $p->slug,
                    'price' => $p->price,
                    'image' => $primary?->filename,
                ];
            });
        return response()->json(['items' => $items]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $data = $request->validate(['product_id' => 'required|exists:products,id']);
        Wishlist::firstOrCreate(['user_id' => $user->id, 'product_id' => $data['product_id']]);
        return response()->json(['status' => 'added']);
    }

    public function destroy(Request $request, Product $product)
    {
        $user = $request->user();
        Wishlist::where('user_id', $user->id)->where('product_id', $product->id)->delete();
        return response()->json(['status' => 'removed']);
    }
}
