<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            $table->string('location', 191)->nullable()->after('category');
            $table->string('delivery_note', 255)->nullable()->after('location');
            $table->string('layout_mode', 10)->default('grid')->after('delivery_note');
            // Product groups the AI detected, e.g. ["Boys", "Girls"]
            $table->json('collections')->nullable()->after('layout_mode');
        });

        Schema::table('catalog_items', function (Blueprint $table) {
            $table->string('collection', 80)->nullable()->after('badge');
        });
    }

    public function down(): void
    {
        Schema::table('catalog_items', function (Blueprint $table) {
            $table->dropColumn('collection');
        });

        Schema::table('mini_apps', function (Blueprint $table) {
            $table->dropColumn(['location', 'delivery_note', 'layout_mode', 'collections']);
        });
    }
};
