<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('team_buys', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mini_app_id')->constrained('mini_apps')->cascadeOnDelete();
            $table->string('team_uid', 64)->unique();
            $table->string('slug', 120)->index();
            $table->string('item_uid', 80);
            $table->string('item_name', 255);
            $table->unsignedInteger('regular_price');
            $table->unsignedInteger('group_price');
            $table->unsignedSmallInteger('target_size')->default(3);
            $table->json('members_json');
            $table->string('status', 32)->default('open')->index();
            $table->timestamp('expires_at');
            $table->timestamps();

            $table->index(['mini_app_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_buys');
    }
};
