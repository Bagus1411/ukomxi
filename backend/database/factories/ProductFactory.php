<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class ProductFactory extends Factory
{
    protected $model = Product::class;

    public function definition(): array
    {
        $name = $this->faker->words(3, true);
        // Ensure a category exists; create helm by default
        $category = \App\Models\Category::first() ?? \App\Models\Category::create([
            'name' => 'Helm',
            'slug' => 'helm',
            'type' => 'helm',
        ]);
        return [
            'category_id' => $category->id,
            'brand' => $this->faker->randomElement(['AGV','Shoei','Arai']),
            'series' => $this->faker->randomElement(['Pro','Elite','Carbon']),
            'color' => $this->faker->safeColorName(),
            'name' => ucfirst($name),
            'slug' => Str::slug($name.'-'.$this->faker->unique()->numberBetween(1,9999)),
            'description' => $this->faker->paragraph(),
            'price' => $this->faker->numberBetween(500000, 3000000),
            'is_active' => true,
        ];
    }
}
