<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            // Storefront template id chosen by the owner (frontend lib/store-templates.ts)
            $table->string('template', 40)->default('fresh-mint')->after('collections');
        });
    }

    public function down(): void
    {
        Schema::table('mini_apps', function (Blueprint $table) {
            $table->dropColumn('template');
        });
    }
};
