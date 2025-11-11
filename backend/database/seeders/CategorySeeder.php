<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['name' => 'Helm', 'slug' => Str::slug('Helm'), 'type' => 'helm'],
            ['name' => 'Visor', 'slug' => Str::slug('Visor'), 'type' => 'visor'],
        ];

        foreach ($data as $c) {
            Category::updateOrCreate(['slug' => $c['slug']], $c);
        }
    }
}
