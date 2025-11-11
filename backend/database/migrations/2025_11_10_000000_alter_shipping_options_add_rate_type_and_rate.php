<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('shipping_options', function (Blueprint $table) {
            $table->string('rate_type')->default('percent')->after('name'); // percent|fixed
            $table->unsignedInteger('rate')->default(0)->after('rate_type'); // basis points for percent, cents for fixed (IDR unit)
        });
    }

    public function down(): void
    {
        Schema::table('shipping_options', function (Blueprint $table) {
            $table->dropColumn(['rate_type', 'rate']);
        });
    }
};
