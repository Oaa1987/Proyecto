<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('materiales', function (Blueprint $table) {
            // Precio por unidad en euros. decimal y no float: el dinero tiene que ser exacto
            $table->decimal('precio', 8, 2)->nullable()->after('minimo');
            $table->string('proveedor', 100)->nullable()->after('precio');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('materiales', function (Blueprint $table) {
            $table->dropColumn(['precio', 'proveedor']);
        });
    }
};
