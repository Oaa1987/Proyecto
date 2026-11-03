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
        Schema::create('reinas', function (Blueprint $table) {
            $table->id();
            // Historial de reinas de cada colmena: solo una queda activa a la vez (RF-17)
            $table->foreignId('colmena_id')->constrained()->cascadeOnDelete();
            $table->year('anio_nacimiento')->nullable();
            $table->boolean('marcada')->default(false);
            $table->enum('color_marca', ['blanco', 'amarillo', 'rojo', 'verde', 'azul'])->nullable();
            $table->enum('origen', ['propia', 'comprada', 'enjambre', 'desconocido'])->default('desconocido');
            $table->boolean('activa')->default(true);
            $table->date('fecha_retirada')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reinas');
    }
};
