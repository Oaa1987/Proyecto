<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tercer grupo de la Base: lo que se vende (miel, polen, jalea real, propóleo).
     */
    public function up(): void
    {
        Schema::table('materiales', function (Blueprint $table) {
            // change() reescribe la columna entera: hay que repetir los valores que ya tenía
            $table->enum('grupo', ['colmenar', 'envasado', 'producto'])->change();
        });
    }

    /**
     * Si ya hay productos guardados, MySQL rechaza el cambio: así no se pierden.
     */
    public function down(): void
    {
        Schema::table('materiales', function (Blueprint $table) {
            $table->enum('grupo', ['colmenar', 'envasado'])->change();
        });
    }
};
