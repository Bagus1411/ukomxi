<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (!Schema::hasColumn('orders', 'midtrans_fee')) {
                $table->unsignedInteger('midtrans_fee')->default(0)->after('total');
            }
            if (!Schema::hasColumn('orders', 'grand_total')) {
                $table->unsignedInteger('grand_total')->default(0)->after('midtrans_fee');
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (Schema::hasColumn('orders', 'grand_total')) {
                $table->dropColumn('grand_total');
            }
            if (Schema::hasColumn('orders', 'midtrans_fee')) {
                $table->dropColumn('midtrans_fee');
            }
        });
    }
};
