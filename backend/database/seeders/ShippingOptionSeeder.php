<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ShippingOption;

class ShippingOptionSeeder extends Seeder
{
    public function run(): void
    {
        // cost becomes dynamic when rate_type=percent; cost column retained for fixed type fallback
        $data = [
            [
                'code' => 'standard',
                'name' => 'Standard (3-5 hari)',
                'cost' => 0,
                'rate_type' => 'percent',
                'rate' => 100, // 1%
                'eta_min' => 3,
                'eta_max' => 5,
                'active' => true,
            ],
            [
                'code' => 'express',
                'name' => 'Express (1-2 hari)',
                'cost' => 0,
                'rate_type' => 'percent',
                'rate' => 200, // 2% of total (subtotal+tax) computed
                'eta_min' => 1,
                'eta_max' => 2,
                'active' => true,
            ],
            [
                'code' => 'instant',
                'name' => 'Instant (<= 1 hari)',
                'cost' => 0,
                'rate_type' => 'percent',
                'rate' => 400, // 4% of total
                'eta_min' => 1,
                'eta_max' => 1,
                'active' => true,
            ],
        ];

        foreach ($data as $row) {
            ShippingOption::updateOrCreate(['code' => $row['code']], $row);
        }
    }
}
