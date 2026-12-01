<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mini_apps', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('owner_email', 191)->nullable()->index();
            $table->string('owner_name', 191)->nullable();
            $table->string('title', 255);
            $table->string('title_bn', 255)->nullable();
            $table->string('tagline', 500);
            $table->string('category', 80)->index();
            $table->string('theme_color', 32)->default('#047857');
            $table->string('accent_color', 32)->default('#f59e0b');
            $table->string('bkash_number', 32)->default('01711-000000');
            $table->string('whatsapp_number', 32)->nullable();
            $table->string('messenger_username', 120)->nullable();
            $table->unsignedInteger('delivery_fee_inside_dhaka')->default(70);
            $table->unsignedInteger('delivery_fee_outside_dhaka')->default(130);
            $table->boolean('group_buy_enabled')->default(true);
            $table->text('prompt_source');
            $table->timestamps();

            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mini_apps');
    }
};
