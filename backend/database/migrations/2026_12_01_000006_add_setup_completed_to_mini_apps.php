<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            $table->boolean('setup_completed')->default(false)->after('is_active');
        });

        // Shops that already exist were configured before this flag existed.
        DB::table('mini_apps')->update(['setup_completed' => true]);
    }

    public function down(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            $table->dropColumn('setup_completed');
        });
    }
};
