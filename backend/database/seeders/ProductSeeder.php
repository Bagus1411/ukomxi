<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $helm = Category::where('type', 'helm')->firstOrFail();
        $visor = Category::where('type', 'visor')->firstOrFail();

        // AGV Pista GP RR with angles (product-level images) and multiple motif variants
        $agv = Product::updateOrCreate(
            ['slug' => 'agv-pista-gp-rr'],
            [
                'category_id' => $helm->id,
                'brand' => 'AGV',
                'series' => 'Pista GP RR',
                'color' => 'Carbon',
                'name' => 'Pista GP RR',
                'description' => 'AGV Pista GP RR with carbon shell and MotoGP lineage.',
                'price' => 25000000,
                'is_active' => true,
            ]
        );
        // Product angles (1..4) for a default motif
        $pistaAngles = [
            'pistagprrmonoiridiumcarbon1.webp',
            'pistagprrmonoiridiumcarbon2.webp',
            'pistagprrmonoiridiumcarbon3.webp',
            'pistagprrmonoiridiumcarbon4.webp',
        ];
        foreach ($pistaAngles as $i => $file) {
            ProductImage::updateOrCreate(
                ['product_id' => $agv->id, 'filename' => $file, 'product_variant_id' => null],
                ['sort_order' => $i, 'is_primary' => $i === 0]
            );
        }
        // Additional motifs used by curated UI (as product-level galleries)
        $motifs = [
            // Carbon (mono red carbon shots)
            ['pistagprrmonoredcarbon.webp','pistagprrmonoredcarbon1.webp','pistagprrmonoredcarbon2.webp','pistagprrmonoredcarbon3.webp'],
            // Catalunya LE
            ['pistagprrcatalunyale1.webp','pistagprrcatalunyale2.webp','pistagprrcatalunyale3.webp','pistagprrcatalunyale4.webp'],
            // Aqua
            ['pistagprraqua1.webp','pistagpprraqua2.webp','pistagprraqua3.webp','pistagprraqua4.webp'],
            // Electrum
            ['pistagprrelectrum1.webp','pistagprrelectrum2.webp','pistagprrelectrum3.webp','pistagprrelectrum4.webp'],
            // Intrepido
            ['pistagprrintrepido1.webp','pistagprrintrepido2.webp','pistagprrintrepido3.webp','pistagprrintrepido4.webp'],
            // Pantera
            ['pistagprrpantera1.webp','pistagprrpantera2.webp','pistagprrpantera3.webp','pistagprrpantera4.webp'],
        ];
        foreach ($motifs as $set) {
            foreach ($set as $j => $file) {
                ProductImage::updateOrCreate(
                    ['product_id' => $agv->id, 'filename' => $file, 'product_variant_id' => null],
                    ['sort_order' => 10 + $j, 'is_primary' => false]
                );
            }
        }
        // Motif variants (thumbnail-driven)
        foreach ([
            ['name' => 'Mono Iridium Carbon', 'sku' => 'AGV-PGRR-MIC', 'price' => 25500000],
            ['name' => 'Catalunya LE', 'sku' => 'AGV-PGRR-CAT', 'price' => 26000000],
            ['name' => 'Aqua', 'sku' => 'AGV-PGRR-AQUA', 'price' => 26000000],
            ['name' => 'Electrum', 'sku' => 'AGV-PGRR-ELEC', 'price' => 26000000],
        ] as $v) {
            ProductVariant::updateOrCreate(
                ['product_id' => $agv->id, 'name' => $v['name']],
                ['sku' => $v['sku'], 'price' => $v['price']]
            );
        }

        // Shoei RF-1400 base with color variants (variant thumbnails)
        $sh = Product::updateOrCreate(
            ['slug' => 'shoei-rf-1400'],
            [
                'category_id' => $helm->id,
                'brand' => 'Shoei',
                'series' => 'RF-1400',
                'color' => 'Variants',
                'name' => 'RF-1400',
                'description' => 'Shoei RF-1400 premium sport-touring helmet.',
                'price' => 12000000,
                'is_active' => true,
            ]
        );
        // Fix file extensions to match existing .jpg assets
        foreach ([
            ['name' => 'Black', 'sku' => 'SH-RF1400-BLK', 'image' => 'rf1400black.jpg'],
            ['name' => 'White', 'sku' => 'SH-RF1400-WHT', 'image' => 'rf1400white.jpg'],
            ['name' => 'Blue', 'sku' => 'SH-RF1400-BLU', 'image' => 'rf1400blue.jpg'],
            ['name' => 'Yellow', 'sku' => 'SH-RF1400-YLW', 'image' => 'rf1400yellow.jpg'],
        ] as $i => $v) {
            $var = ProductVariant::updateOrCreate(
                ['product_id' => $sh->id, 'name' => $v['name']],
                ['sku' => $v['sku']]
            );
            if (!empty($v['image'])) {
                ProductImage::updateOrCreate(
                    ['product_id' => $sh->id, 'product_variant_id' => $var->id, 'filename' => $v['image']],
                    ['sort_order' => 0, 'is_primary' => true]
                );
            }
        }

        // Additional curated helmets
        $curatedHelmets = [
            [
                'brand' => 'Shoei', 'name' => 'X-Fifteen Marquez', 'slug' => 'shoei-x-fifteen-marquez',
                'price' => 18000000,
                'series' => 'X-Fifteen', 'color' => 'Marquez',
                'images' => ['x15marquez.jpg']
            ],
            [
                'brand' => 'Shoei', 'name' => 'X-Fifteen Daijiro', 'slug' => 'shoei-x-fifteen-daijiro',
                'price' => 18000000,
                'series' => 'X-Fifteen', 'color' => 'Daijiro',
                'images' => ['x15daijiro.jpg']
            ],
            [
                'brand' => 'Shoei', 'name' => 'X-Fifteen', 'slug' => 'shoei-x-fifteen',
                'price' => 16000000,
                'series' => 'X-Fifteen', 'color' => 'Variants',
                'images' => ['x15white.jpg','x15.jpg']
            ],
            [
                'brand' => 'Shoei', 'name' => 'Hornet X2', 'slug' => 'shoei-hornet-x2',
                'price' => 14000000,
                'series' => 'Hornet X2', 'color' => 'Variants',
                'images' => ['hornetx2.jpg','hornetx2gray.jpg','hornetx2white.jpg']
            ],
            [
                'brand' => 'AGV', 'name' => 'K1S Dot Black', 'slug' => 'agv-k1s-dot-black',
                'price' => 8500000,
                'series' => 'K1S', 'color' => 'Black',
                'images' => ['k1sdotblack.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K1S Soleluna 2018', 'slug' => 'agv-k1s-soleluna-2018',
                'price' => 9000000,
                'series' => 'K1S', 'color' => 'Soleluna 2018',
                'images' => ['k1sdotsoleluna2018.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K1S Dot Fastlap', 'slug' => 'agv-k1s-dot-fastlap',
                'price' => 8800000,
                'series' => 'K1S', 'color' => 'Fastlap',
                'images' => ['k1sdotfastlap.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K1S Dot Lion', 'slug' => 'agv-k1s-dot-lion',
                'price' => 8800000,
                'series' => 'K1S', 'color' => 'Lion',
                'images' => ['k1sdotlion.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K3 Dot', 'slug' => 'agv-k3-dot',
                'price' => 6500000,
                'series' => 'K3', 'color' => 'Black',
                'images' => ['k3dot.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K3 Dot Rossi', 'slug' => 'agv-k3-dot-rossi',
                'price' => 7000000,
                'series' => 'K3', 'color' => 'Rossi',
                'images' => ['k3dotrossi.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K3 Dot Striga', 'slug' => 'agv-k3-dot-striga',
                'price' => 7000000,
                'series' => 'K3', 'color' => 'Striga',
                'images' => ['k3dotstriga.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K6S Dot Black', 'slug' => 'agv-k6s-dot-black',
                'price' => 9500000,
                'series' => 'K6S', 'color' => 'Black',
                'images' => ['k6sdotblack.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K6S Dot Bezzechi', 'slug' => 'agv-k6s-dot-bezzechi',
                'price' => 9800000,
                'series' => 'K6S', 'color' => 'Bezzechi',
                'images' => ['k6sdotbezzechi.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'K6S Dot Eraser', 'slug' => 'agv-k6s-dot-eraser',
                'price' => 9800000,
                'series' => 'K6S', 'color' => 'Eraser',
                'images' => ['k6sdoterazer.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'AX9 Dot', 'slug' => 'agv-ax9-dot',
                'price' => 8900000,
                'series' => 'AX9', 'color' => 'Black',
                'images' => ['ax9dot.webp']
            ],
            [
                'brand' => 'AGV', 'name' => 'AX9 Dot Steppa', 'slug' => 'agv-ax9-dot-steppa',
                'price' => 9200000,
                'series' => 'AX9', 'color' => 'Steppa',
                'images' => ['ax9dotsteppa.webp']
            ],
            [
                'brand' => 'Shoei', 'name' => 'GT-Air 3', 'slug' => 'shoei-gt-air-3',
                'price' => 15000000,
                'series' => 'GT-Air', 'color' => 'Black',
                'images' => ['gtair3.jpg']
            ],
            [
                'brand' => 'Shoei', 'name' => 'Neotec 3', 'slug' => 'shoei-neotec-3',
                'price' => 18000000,
                'series' => 'Neotec', 'color' => 'Gray',
                'images' => ['neotec3.png']
            ],
            [
                'brand' => 'Shoei', 'name' => 'VFX-EVO', 'slug' => 'shoei-vfx-evo',
                'price' => 12000000,
                'series' => 'VFX-EVO', 'color' => 'Variants',
                'images' => ['vfx-evo.jpg','vfxevosparkle.jpg']
            ],
            [
                'brand' => 'Shoei', 'name' => 'RJ Platinum R', 'slug' => 'shoei-rj-platinum-r',
                'price' => 5500000,
                'series' => 'RJ Platinum R', 'color' => 'Black',
                'images' => ['rjplatinumr.jpg']
            ],
        ];
        foreach ($curatedHelmets as $c) {
            $p = Product::updateOrCreate(
                ['slug' => $c['slug']],
                [
                    'category_id' => $helm->id,
                    'brand' => $c['brand'],
                    'series' => $c['series'] ?? null,
                    'color' => $c['color'] ?? null,
                    'name' => $c['name'],
                    'description' => $c['brand'].' '.$c['name'],
                    'price' => $c['price'],
                    'is_active' => true,
                ]
            );
            foreach ($c['images'] as $i => $file) {
                ProductImage::updateOrCreate(
                    ['product_id' => $p->id, 'filename' => $file, 'product_variant_id' => null],
                    ['sort_order' => $i, 'is_primary' => $i === 0]
                );
            }
        }

        // Visors for Pista GP RR
        $pistaVisor = Product::updateOrCreate(
            ['slug' => 'pista-gp-rr-visor'],
            [
                'category_id' => $visor->id,
                'brand' => 'AGV',
                'series' => 'Pista GP RR',
                'name' => 'Pista GP RR Visor',
                'description' => 'Replacement visor for AGV Pista GP RR.',
                'price' => 1500000,
                'is_active' => true,
            ]
        );
        foreach ([
            ['name' => 'Tinted 80', 'sku' => 'AGV-VIS-PGRR-TNT80', 'image' => 'visortinted80.webp'],
            ['name' => 'Smoke 50', 'sku' => 'AGV-VIS-PGRR-SMK50', 'image' => 'visorsmoke50.webp'],
            ['name' => 'Iridium Blue', 'sku' => 'AGV-VIS-PGRR-IRIBLU', 'image' => 'visoriridiumblue.webp'],
            ['name' => 'Clear', 'sku' => 'AGV-VIS-PGRR-CLR', 'image' => 'visorclear.webp'],
        ] as $i => $v) {
            $var = ProductVariant::updateOrCreate(
                ['product_id' => $pistaVisor->id, 'name' => $v['name']],
                ['sku' => $v['sku']]
            );
            ProductImage::updateOrCreate(
                ['product_id' => $pistaVisor->id, 'product_variant_id' => $var->id, 'filename' => $v['image']],
                ['sort_order' => 0, 'is_primary' => true]
            );
        }

        // Additional curated visors (generic)
        // Existing curated visors + dynamic generation from filename keywords
        $curatedVisors = [
            ['brand' => 'AGV', 'name' => 'Visor Tinted 80%', 'slug' => 'visor-tinted-80', 'price' => 2000000, 'image' => 'visortinted80.webp', 'series' => 'Pista GP RR', 'color' => 'Tinted 80'],
            ['brand' => 'AGV', 'name' => 'Visor Smoke 50%', 'slug' => 'visor-smoke-50', 'price' => 1900000, 'image' => 'visorsmoke50.webp', 'series' => 'Pista GP RR', 'color' => 'Smoke 50'],
            ['brand' => 'AGV', 'name' => 'Visor Iridium Gold', 'slug' => 'visor-iridium-gold', 'price' => 2400000, 'image' => 'visorgold.webp', 'series' => 'Pista GP RR', 'color' => 'Iridium Gold'],
            ['brand' => 'AGV', 'name' => 'Visor Iridium Silver', 'slug' => 'visor-iridium-silver', 'price' => 2400000, 'image' => 'visorsilver.webp', 'series' => 'Pista GP RR', 'color' => 'Iridium Silver'],
        ];

        // Additional visor filenames (simulate scanning public/images). Add if not already in curated list.
        $extraVisorFiles = [
            'sportmodulartinted.webp',
            'tourmodularsmoke50.webp',
            'tourmodulariridiumgold.webp',
            'tourmodulariridiumsilver.webp',
            'sportmodulariridiumgold.webp',
            'sportmodularclear.webp',
            'tourmodularclear.webp',
            'k3tinted80.webp',
            'k3smoke80.webp',
            'k3iridiumgold.webp',
            'k3iridiumsilver.webp',
            'k3iridiumblue.webp',
            'k6tinted80.webp',
            'k6iridiumgold.webp',
            'k6iridiumblue.webp',
            'k6siridiumsilver.webp',
            'ax9tinted80.webp',
            'ax9iridiumsilver.webp',
            'pistagprrtinted.webp',
            'pistagprriridiumgold.webp',
            'pistagprriridiumblue.webp',
        ];
        foreach ($extraVisorFiles as $vf) {
            $base = pathinfo($vf, PATHINFO_FILENAME); // e.g. sportmodulartinted80
            $keywords = ['tinted' => 'Tinted', 'smoke' => 'Smoke', 'iridium' => 'Iridium', 'clear' => 'Clear'];
            $matched = null;
            foreach ($keywords as $k => $label) {
                if (str_contains($base, $k)) { $matched = $label; break; }
            }
            if (!$matched) continue; // skip non visor-like files
            $slug = 'visor-'.$base; // unique slug
            // Avoid duplicates by slug
            if (in_array($slug, array_column($curatedVisors, 'slug'))) continue;
            // Human readable name: capitalize base segments
            $name = 'Visor '.ucwords(str_replace(['-', '_'], ' ', $matched)).(preg_match('/(\d+)/', $base, $m) ? ' '.$m[1] : '');
            $price = match($matched) {
                'Tinted' => 2000000,
                'Smoke' => 1900000,
                'Iridium' => 2400000,
                'Clear' => 1500000,
                default => 1800000,
            };
            $curatedVisors[] = [
                'brand' => 'AGV',
                'name' => $name,
                'slug' => $slug,
                'price' => $price,
                'image' => $vf,
                'series' => 'Pista GP RR',
                'color' => $matched,
            ];
        }
        foreach ($curatedVisors as $c) {
            $p = Product::updateOrCreate(
                ['slug' => $c['slug']],
                [
                    'category_id' => $visor->id,
                    'brand' => $c['brand'],
                    'series' => $c['series'] ?? null,
                    'color' => $c['color'] ?? null,
                    'name' => $c['name'],
                    'description' => $c['name'],
                    'price' => $c['price'],
                    'is_active' => true,
                ]
            );
            ProductImage::updateOrCreate(
                ['product_id' => $p->id, 'filename' => $c['image'], 'product_variant_id' => null],
                ['sort_order' => 0, 'is_primary' => true]
            );
        }

        // Create explicit Pista GP RR color variants as separate products for direct slugs
        $pistaVariants = [
            ['slug' => 'agv-pista-gp-rr-iridium', 'name' => 'Pista GP RR Iridium', 'color' => 'Iridium', 'images' => ['pistagprrmonoiridiumcarbon1.webp','pistagprrmonoiridiumcarbon2.webp','pistagprrmonoiridiumcarbon3.webp','pistagprrmonoiridiumcarbon4.webp']],
            ['slug' => 'agv-pista-gp-rr-carbon', 'name' => 'Pista GP RR Carbon', 'color' => 'Carbon', 'images' => ['pistagprrmonoredcarbon.webp','pistagprrmonoredcarbon1.webp','pistagprrmonoredcarbon2.webp','pistagprrmonoredcarbon3.webp']],
            ['slug' => 'agv-pista-gp-rr-aqua', 'name' => 'Pista GP RR Aqua', 'color' => 'Aqua', 'images' => ['pistagprraqua1.webp','pistagpprraqua2.webp','pistagprraqua3.webp','pistagprraqua4.webp']],
            ['slug' => 'agv-pista-gp-rr-electrum', 'name' => 'Pista GP RR Electrum', 'color' => 'Electrum', 'images' => ['pistagprrelectrum1.webp','pistagprrelectrum2.webp','pistagprrelectrum3.webp','pistagprrelectrum4.webp']],
            ['slug' => 'agv-pista-gp-rr-intrepido', 'name' => 'Pista GP RR Intrepido', 'color' => 'Intrepido', 'images' => ['pistagprrintrepido1.webp','pistagprrintrepido2.webp','pistagprrintrepido3.webp','pistagprrintrepido4.webp']],
            ['slug' => 'agv-pista-gp-rr-pantera', 'name' => 'Pista GP RR Pantera', 'color' => 'Pantera', 'images' => ['pistagprrpantera1.webp','pistagprrpantera2.webp','pistagprrpantera3.webp','pistagprrpantera4.webp']],
        ];
        foreach ($pistaVariants as $pv) {
            $p = Product::updateOrCreate(
                ['slug' => $pv['slug']],
                [
                    'category_id' => $helm->id,
                    'brand' => 'AGV',
                    'series' => 'Pista GP RR',
                    'color' => $pv['color'],
                    'name' => $pv['name'],
                    'description' => $pv['name'],
                    'price' => 25000000,
                    'is_active' => true,
                ]
            );
            foreach ($pv['images'] as $i => $file) {
                ProductImage::updateOrCreate(
                    ['product_id' => $p->id, 'filename' => $file, 'product_variant_id' => null],
                    ['sort_order' => $i, 'is_primary' => $i === 0]
                );
            }
        }
    }
}
