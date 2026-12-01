<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('catalog_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mini_app_id')->constrained('mini_apps')->cascadeOnDelete();
            $table->string('item_uid', 80);
            $table->string('name', 255);
            $table->string('name_bn', 255)->nullable();
            $table->text('description');
            $table->unsignedInteger('price');
            $table->unsignedInteger('group_price');
            $table->unsignedSmallInteger('min_group_size')->default(3);
            $table->string('image_emoji', 32)->default('🛍️');
            $table->mediumText('image_url')->nullable();
            $table->string('badge', 80)->nullable();
            $table->unsignedInteger('stock')->default(20);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['mini_app_id', 'item_uid']);
            $table->index(['mini_app_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('catalog_items');
    }
};
