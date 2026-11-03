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
        Schema::create('tratamientos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('colmena_id')->constrained()->cascadeOnDelete();
            $table->string('producto', 100);
            $table->string('materia_activa', 100)->nullable();
            $table->enum('motivo', ['varroa', 'nosemosis', 'loque', 'otro'])->default('varroa');
            $table->string('dosis', 50)->nullable();
            $table->date('fecha_inicio');
            $table->date('fecha_fin')->nullable(); // sin fecha de fin = tratamiento en curso (RF-21)
            $table->text('observaciones')->nullable();
            $table->timestamps();

            $table->index(['colmena_id', 'fecha_inicio']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tratamientos');
    }
};
