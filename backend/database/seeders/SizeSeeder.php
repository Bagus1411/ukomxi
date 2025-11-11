<?php

namespace Database\Seeders;

use App\Models\Size;
use App\Models\Product;
use Illuminate\Database\Seeder;

class SizeSeeder extends Seeder
{
    public function run(): void
    {
        $sizes = ['XS','S','M','L','XL','XXL'];
        foreach ($sizes as $s) {
            Size::firstOrCreate(['name' => $s]);
        }

        // Attach sizes with sample stock to helmets if not already
        $helmets = Product::whereHas('category', fn($q) => $q->where('type','helm'))
            ->get();
        foreach ($helmets as $helmet) {
            foreach ($sizes as $idx => $s) {
                $size = Size::where('name',$s)->first();
                if (!$helmet->sizes()->where('size_id',$size->id)->exists()) {
                    $helmet->sizes()->attach($size->id, [
                        // Simple demo stock logic: more stock for middle sizes
                        'stock' => $s === 'M' || $s === 'L' ? 5 : 2,
                    ]);
                }
            }
        }
    }
}
