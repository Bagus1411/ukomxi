<?php

namespace Database\Factories;

use App\Models\ProductVariant;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class ProductVariantFactory extends Factory
{
    protected $model = ProductVariant::class;

    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'name' => $this->faker->colorName(),
            'sku' => strtoupper(Str::random(8)),
            'price' => $this->faker->numberBetween(500000, 3000000),
            'compare_at_price' => null,
            'stock' => $this->faker->numberBetween(0, 10),
            'low_stock_threshold' => 2,
            'meta' => [],
        ];
    }
}
