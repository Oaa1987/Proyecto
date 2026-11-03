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
        Schema::create('revisiones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('colmena_id')->constrained()->cascadeOnDelete();
            $table->date('fecha');
            $table->boolean('reina_vista')->default(false);
            $table->boolean('hay_puesta')->default(false); // huevos o cría joven
            // Número de cuadros (RF-19): unsigned impide guardar negativos
            $table->unsignedTinyInteger('cuadros_cria')->nullable();
            $table->unsignedTinyInteger('cuadros_miel')->nullable();
            // Sin valor = no se midió; "nulo" = se midió y no había varroa
            $table->enum('nivel_varroa', ['nulo', 'bajo', 'medio', 'alto'])->nullable();
            $table->enum('temperamento', ['tranquila', 'normal', 'agresiva'])->nullable();
            $table->enum('estado_general', ['bueno', 'regular', 'malo'])->default('bueno');
            $table->text('observaciones')->nullable();
            $table->timestamps();

            // Acelera el historial y la "última revisión" de cada colmena
            $table->index(['colmena_id', 'fecha']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('revisiones');
    }
};
