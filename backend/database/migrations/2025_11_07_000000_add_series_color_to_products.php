<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (!Schema::hasColumn('products', 'series')) {
                $table->string('series')->nullable()->after('brand');
            }
            if (!Schema::hasColumn('products', 'color')) {
                $table->string('color')->nullable()->after('series');
            }
            // Helpful indexes for filtering
            $table->index(['brand']);
            $table->index(['series']);
            $table->index(['color']);
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (Schema::hasColumn('products', 'series')) {
                $table->dropColumn('series');
            }
            if (Schema::hasColumn('products', 'color')) {
                $table->dropColumn('color');
            }
        });
    }
};
