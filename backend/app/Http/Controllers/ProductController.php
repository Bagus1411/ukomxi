<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function catalog(Request $request)
    {
        $type = $request->query('type') ?? $request->query('category') ?? 'helm';
        $category = Category::where('type', $type)->first();

        $query = Product::query()->with(['images' => function ($q) {
            $q->orderBy('sort_order');
        }])->where('is_active', true);

        if ($category) {
            $query->where('category_id', $category->id);
        }

        // Filters
        if ($q = $request->query('q')) {
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%$q%")
                    ->orWhere('brand', 'like', "%$q%");
            });
        }
        if ($brand = $request->query('brand')) {
            $query->where('brand', $brand);
        }
        if ($series = $request->query('series')) {
            $query->where('series', $series);
        }
        if ($color = $request->query('color')) {
            $query->where('color', $color);
        }
        if ($min = $request->query('price_min')) {
            $query->where('price', '>=', (int) $min);
        }
        if ($max = $request->query('price_max')) {
            $query->where('price', '<=', (int) $max);
        }

        // Clone for facet computation before pagination mutates the builder
        $facetSource = clone $query;

        // Sorting
        $sort = $request->query('sort'); // new|price_asc|price_desc|name_asc|name_desc
        if ($sort === 'price_asc') {
            $query->orderBy('price', 'asc');
        } elseif ($sort === 'price_desc') {
            $query->orderBy('price', 'desc');
        } elseif ($sort === 'name_desc') {
            $query->orderBy('name', 'desc');
        } else {
            // default: brand asc, name asc
            $query->orderBy('brand')->orderBy('name');
        }
        // Pagination for performance
        $perPage = (int) ($request->query('per_page') ?? 24);
        $perPage = max(6, min(60, $perPage));
        $page = (int) ($request->query('page') ?? 1);

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);
        $products = $paginator->items();

        $items = collect($products)->map(function ($p) {
            $primary = $p->images->firstWhere('is_primary', true) ?? $p->images->first();
            return [
                'id' => $p->id,
                'brand' => $p->brand,
                'series' => $p->series,
                'color' => $p->color,
                'name' => $p->name,
                'slug' => $p->slug,
                'price' => $p->price,
                'image' => $primary?->filename,
                // limit preview images to first 4 to keep payload light
                'images' => $p->images->take(4)->pluck('filename')->toArray(),
            ];
        })->values();

        $facetBrands = (clone $facetSource)
            ->select('brand')
            ->whereNotNull('brand')
            ->distinct()
            ->pluck('brand')
            ->filter()
            ->values()
            ->sort()
            ->values();
        $facetSeries = (clone $facetSource)
            ->select('series')
            ->whereNotNull('series')
            ->distinct()
            ->pluck('series')
            ->filter()
            ->values()
            ->sort()
            ->values();
        $facetColors = (clone $facetSource)
            ->select('color')
            ->whereNotNull('color')
            ->distinct()
            ->pluck('color')
            ->filter()
            ->values()
            ->sort()
            ->values();

        return response()->json([
            'items' => $items,
            'meta' => [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'facets' => [
                    'brands' => $facetBrands,
                    'series' => $facetSeries,
                    'colors' => $facetColors,
                ],
            ],
        ]);
    }

    public function show(string $slug)
    {
        $product = Product::with(['variants.images', 'images', 'category', 'sizes'])
            ->where('slug', $slug)->firstOrFail();

        // Rating summary
        $rating = \App\Models\Review::selectRaw('COALESCE(AVG(rating),0) as avg, COUNT(*) as cnt')
            ->where('product_id', $product->id)
            ->first();

        // Total units sold (sum of quantities in paid orders)
        $sold = \App\Models\OrderItem::where('product_id', $product->id)
            ->whereHas('order', function ($q) {
                $q->where('payment_status', 'paid');
            })
            ->sum('quantity');

        // Related items from same category (exclude self)
        $related = Product::with(['images' => function ($q) { $q->orderBy('sort_order'); }])
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->where('is_active', true)
            ->orderBy('brand')->orderBy('name')
            ->limit(8)
            ->get()
            ->map(function ($p) {
                $primary = $p->images->firstWhere('is_primary', true) ?? $p->images->first();
                return [
                    'id' => $p->id,
                    'brand' => $p->brand,
                    'name' => $p->name,
                    'slug' => $p->slug,
                    'price' => $p->price,
                    'image' => $primary?->filename,
                ];
            });

        return response()->json([
            'id' => $product->id,
            'brand' => $product->brand,
            'series' => $product->series,
            'color' => $product->color,
            'name' => $product->name,
            'slug' => $product->slug,
            'description' => $product->description,
            'price' => (int) $product->price,
            'sold' => (int) $sold,
            'images' => $product->images->map(fn($img) => [
                'filename' => $img->filename,
                'sort_order' => $img->sort_order,
                'is_primary' => (bool) $img->is_primary,
            ]),
            'variants' => $product->variants->map(function ($v) {
                return [
                    'id' => $v->id,
                    'name' => $v->name,
                    'sku' => $v->sku,
                    'price' => (int) $v->price,
                    'compare_at_price' => (int) ($v->compare_at_price ?? 0),
                    'stock' => (int) ($v->stock ?? 0),
                    'low_stock' => method_exists($v, 'isLowStock') ? $v->isLowStock() : false,
                    'stock_updated_at' => $v->updated_at?->toIso8601String(),
                    'images' => $v->images->map(fn($img) => [
                        'filename' => $img->filename,
                        'sort_order' => $img->sort_order,
                        'is_primary' => (bool) $img->is_primary,
                    ]),
                ];
            }),
            'sizes' => $product->sizes->map(function ($s) {
                return [
                    'id' => $s->id,
                    'name' => $s->name,
                    'stock' => (int) $s->pivot->stock,
                    'available' => $s->pivot->stock > 0,
                    'stock_updated_at' => $s->pivot->updated_at?->toIso8601String(),
                ];
            }),
            'rating' => [
                'avg' => round((float)($rating->avg ?? 0), 1),
                'count' => (int)($rating->cnt ?? 0),
            ],
            'related' => $related,
        ]);
    }

    // Lightweight stock/status endpoint for polling
    public function stock(string $slug)
    {
        $product = Product::with(['variants', 'sizes'])
            ->where('slug', $slug)->firstOrFail();
        return response()->json([
            'id' => $product->id,
            'slug' => $product->slug,
            'variants' => $product->variants->map(fn($v) => [
                'id' => $v->id,
                'stock' => (int) $v->stock,
                'low_stock' => method_exists($v, 'isLowStock') ? $v->isLowStock() : false,
                'updated_at' => $v->updated_at?->toIso8601String(),
            ]),
            'sizes' => $product->sizes->map(fn($s) => [
                'id' => $s->id,
                'stock' => (int) $s->pivot->stock,
                'available' => $s->pivot->stock > 0,
                'updated_at' => $s->pivot->updated_at?->toIso8601String(),
            ]),
        ]);
    }
}
