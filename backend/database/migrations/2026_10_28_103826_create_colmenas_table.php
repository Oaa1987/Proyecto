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
        Schema::create('colmenas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('apiario_id')->constrained()->cascadeOnDelete();
            $table->string('codigo', 30);
            $table->enum('tipo', ['layens', 'langstroth', 'dadant', 'perfeccion', 'otro'])->default('langstroth');
            $table->enum('estado', ['activa', 'huerfana', 'enjambrada', 'muerta', 'vendida'])->default('activa');
            $table->date('fecha_alta')->nullable();
            $table->text('notas')->nullable();
            $table->timestamps();

            $table->unique(['apiario_id', 'codigo']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('colmenas');
    }
};
