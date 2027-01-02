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
        Schema::create('movimientos_material', function (Blueprint $table) {
            $table->id();
            // Al borrar el material se va su historial
            $table->foreignId('material_id')->constrained('materiales')->cascadeOnDelete();
            $table->integer('cambio'); // con signo: +5 entra, -2 sale
            $table->unsignedInteger('cantidad_final');
            $table->enum('motivo', ['alta', 'ajuste', 'envasado', 'edicion']);
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('movimientos_material');
    }
};
