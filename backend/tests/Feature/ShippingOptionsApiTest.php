<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\{User, Product, Cart};

describe('Shipping Options API', function () {
    uses(RefreshDatabase::class);

    beforeEach(function () {
        $this->user = User::factory()->create();
        // simple product to populate cart
        $this->product = Product::factory()->create(['price' => 1500000]);
        // seed via seeder (economy removed)
        $this->seed(\Database\Seeders\ShippingOptionSeeder::class);
    });

    it('returns only standard, express, instant without economy', function () {
        $this->actingAs($this->user);
        // create cart and add item so cost percentages compute
        $cart = Cart::create(['user_id' => $this->user->id, 'status' => 'active']);
        $cart->items()->create([
            'product_id' => $this->product->id,
            'quantity' => 1,
            'unit_price' => $this->product->price,
            'total_price' => $this->product->price,
        ]);
        $res = $this->withHeader('Authorization','Bearer test')
            ->getJson('/api/shipping/options')
            ->assertStatus(200)
            ->json('options');
        $codes = collect($res)->pluck('code')->values()->all();
        expect($codes)->toBeArray()
            ->and($codes)->toContain('standard')
            ->and($codes)->toContain('express')
            ->and($codes)->toContain('instant')
            ->and($codes)->not->toContain('economy');
    });
});
