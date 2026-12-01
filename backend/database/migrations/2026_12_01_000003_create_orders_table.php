<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mini_app_id')->constrained('mini_apps')->cascadeOnDelete();
            $table->string('order_code', 32)->unique();
            $table->string('slug', 120)->index();
            $table->string('buyer_name', 191);
            $table->string('buyer_phone', 32)->index();
            $table->text('delivery_address');
            $table->string('delivery_zone', 32)->default('inside_dhaka');
            $table->json('items_json');
            $table->unsignedInteger('subtotal');
            $table->unsignedInteger('delivery_fee')->default(0);
            $table->unsignedInteger('total_amount');
            $table->string('payment_method', 32)->default('bkash');
            $table->string('bkash_trx_id', 64)->nullable();
            $table->string('payment_status', 32)->default('pending')->index();
            $table->string('order_status', 32)->default('placed')->index();
            $table->string('courier_provider', 64)->nullable();
            $table->string('courier_tracking_id', 64)->nullable();
            $table->string('team_buy_id', 64)->nullable();
            $table->timestamps();

            $table->index(['mini_app_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
