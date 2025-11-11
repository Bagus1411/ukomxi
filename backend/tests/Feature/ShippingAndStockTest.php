<?php

use App\Models\{User, Product, ProductVariant, Size, ShippingOption, Cart};
use Illuminate\Foundation\Testing\RefreshDatabase;

describe('Shipping and Stock', function () {
    uses(RefreshDatabase::class);

    beforeEach(function () {
        $this->user = User::factory()->create();
        // basic product
    $this->product = Product::factory()->create(['price' => 1000000]);
        // size + pivot stock
        $size = Size::create(['name' => 'M']);
        $this->product->sizes()->attach($size->id, ['stock' => 5]);
        // variant with stock
        $this->variant = ProductVariant::factory()->create([
            'product_id' => $this->product->id,
            'price' => 1200000,
            'stock' => 3,
        ]);
        // seed shipping options
        ShippingOption::create(['code' => 'standard','name' => 'Standard','cost' => 0,'rate_type'=>'percent','rate'=>100,'eta_min'=>3,'eta_max'=>5,'active'=>true]);
        ShippingOption::create(['code' => 'express','name' => 'Express','cost' => 0,'rate_type'=>'percent','rate'=>200,'eta_min'=>1,'eta_max'=>2,'active'=>true]);
    });

    it('prevents adding cart item beyond stock', function () {
        // For tests without full auth token system, bypass middleware by not sending Authorization header and temporarily disabling auth requirement via route mocking would be ideal.
        // Instead we simulate authenticated context by actingAs.
        $this->actingAs($this->user);
        // add within stock
        $this->withHeader('Authorization', 'Bearer test')
            ->postJson('/api/cart/items', [
                'product_id' => $this->product->id,
                'variant_id' => $this->variant->id,
                'quantity' => 2,
            ])->assertStatus(200);
        // attempt exceed
        $this->withHeader('Authorization', 'Bearer test')
            ->postJson('/api/cart/items', [
                'product_id' => $this->product->id,
                'variant_id' => $this->variant->id,
                'quantity' => 5,
            ])->assertStatus(422);
    });

    it('computes express shipping as 2 percent of subtotal+tax', function () {
    $this->actingAs($this->user);
        // create cart + item
        $cart = Cart::create(['user_id' => $this->user->id, 'status' => 'active']);
        $cart->items()->create([
            'product_id' => $this->product->id,
            'quantity' => 1,
            'unit_price' => 1000000,
            'total_price' => 1000000,
        ]);
        $res = $this->withHeader('Authorization', 'Bearer test')
            ->getJson('/api/shipping/options')
            ->assertStatus(200)
            ->json('options');
        $express = collect($res)->firstWhere('code','express');
        $subtotal = 1000000; $tax = (int) round($subtotal * 0.11); // 11%
        $expected = (int) round(($subtotal + $tax) * 0.02);
        expect($express['cost'])->toBe($expected);
    });
});
