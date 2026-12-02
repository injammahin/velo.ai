<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            // Owner-uploaded shop logo and cover/banner image (URLs)
            $table->mediumText('logo_url')->nullable()->after('template');
            $table->mediumText('cover_url')->nullable()->after('logo_url');
        });
    }

    public function down(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            $table->dropColumn(['logo_url', 'cover_url']);
        });
    }
};
