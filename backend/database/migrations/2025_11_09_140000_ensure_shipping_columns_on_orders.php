<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Ensure discount/tax columns first
            if (!Schema::hasColumn('orders','discount_total')) {
                $table->unsignedInteger('discount_total')->default(0)->after('shipping_cost');
            }
            if (!Schema::hasColumn('orders','tax_total')) {
                $table->unsignedInteger('tax_total')->default(0)->after('discount_total');
            }
            if (!Schema::hasColumn('orders','tax_rate')) {
                $table->decimal('tax_rate',5,2)->default(11.00)->after('tax_total');
            }

            // Shipping method columns; place them after existing columns if present
            if (!Schema::hasColumn('orders','shipping_method_code')) {
                $after = Schema::hasColumn('orders','tax_rate') ? 'tax_rate' : 'shipping_cost';
                $table->string('shipping_method_code')->nullable()->after($after);
            }
            if (!Schema::hasColumn('orders','shipping_eta_min')) {
                $table->unsignedSmallInteger('shipping_eta_min')->nullable()->after('shipping_method_code');
            }
            if (!Schema::hasColumn('orders','shipping_eta_max')) {
                $table->unsignedSmallInteger('shipping_eta_max')->nullable()->after('shipping_eta_min');
            }
        });
    }
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            foreach (['shipping_eta_max','shipping_eta_min','shipping_method_code'] as $col) {
                if (Schema::hasColumn('orders',$col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
