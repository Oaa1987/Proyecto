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
        Schema::create('alimentaciones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('colmena_id')->constrained()->cascadeOnDelete();
            $table->date('fecha');
            $table->enum('tipo', ['jarabe_1_1', 'jarabe_2_1', 'candy', 'polen', 'otro']);
            // Número para poder validar que es positiva y sumar lo gastado (RF-23)
            $table->decimal('cantidad', 6, 2);
            $table->enum('unidad', ['kg', 'l'])->default('kg');
            $table->text('observaciones')->nullable();
            $table->timestamps();

            $table->index(['colmena_id', 'fecha']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('alimentaciones');
    }
};
