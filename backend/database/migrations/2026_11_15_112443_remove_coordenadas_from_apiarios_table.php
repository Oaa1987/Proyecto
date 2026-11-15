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
        Schema::table('apiarios', function (Blueprint $table) {
            $table->dropColumn(['latitud', 'longitud']);
        });
    }

    public function down(): void
    {
        // Para poder deshacerla con migrate:rollback: vuelven tal como estaban
        Schema::table('apiarios', function (Blueprint $table) {
            $table->decimal('latitud', 10, 7)->nullable()->after('ubicacion');
            $table->decimal('longitud', 10, 7)->nullable()->after('latitud');
        });
    }
};
