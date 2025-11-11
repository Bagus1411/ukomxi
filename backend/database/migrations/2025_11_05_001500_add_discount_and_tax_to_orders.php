<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedInteger('discount_total')->default(0)->after('shipping_cost');
            $table->unsignedInteger('tax_total')->default(0)->after('discount_total');
            $table->decimal('tax_rate', 5, 2)->default(11.00)->after('tax_total');
            $table->string('shipping_method_code')->nullable()->after('tax_rate');
            $table->unsignedSmallInteger('shipping_eta_min')->nullable()->after('shipping_method_code');
            $table->unsignedSmallInteger('shipping_eta_max')->nullable()->after('shipping_eta_min');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['shipping_eta_max','shipping_eta_min','shipping_method_code','tax_rate','discount_total', 'tax_total']);
        });
    }
};
