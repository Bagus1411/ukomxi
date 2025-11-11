<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('product_variants', function (Blueprint $table) {
            $table->unsignedInteger('compare_at_price')->nullable()->after('price');
            $table->integer('stock')->default(0)->after('compare_at_price');
            $table->integer('low_stock_threshold')->default(0)->after('stock');
        });
    }

    public function down(): void
    {
        Schema::table('product_variants', function (Blueprint $table) {
            $table->dropColumn(['compare_at_price', 'stock', 'low_stock_threshold']);
        });
    }
};
