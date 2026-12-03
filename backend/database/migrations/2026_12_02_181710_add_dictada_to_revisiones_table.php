<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Marca las revisiones creadas por voz desde MaIA, para listarlas en su pestaña.
     * Las que ya existen se hicieron con el formulario: quedan en false.
     */
    public function up(): void
    {
        Schema::table('revisiones', function (Blueprint $table) {
            $table->boolean('dictada')->default(false)->after('observaciones');
        });
    }

    public function down(): void
    {
        Schema::table('revisiones', function (Blueprint $table) {
            $table->dropColumn('dictada');
        });
    }
};
