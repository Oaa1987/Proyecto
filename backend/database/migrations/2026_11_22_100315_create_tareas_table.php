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
        Schema::create('tareas', function (Blueprint $table) {
            $table->id();
            // Al borrar la cuenta se van sus tareas
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // Opcional: al borrar la colmena, la tarea se queda sin colmena en vez de desaparecer
            $table->foreignId('colmena_id')->nullable()->constrained()->nullOnDelete();
            $table->string('titulo');
            $table->text('detalle')->nullable();
            $table->date('fecha')->nullable(); // para cuándo es; sin fecha = cuando se pueda
            $table->boolean('hecha')->default(false);
            $table->timestamps();

            // La lista se pide siempre por usuario y separando pendientes de hechas
            $table->index(['user_id', 'hecha']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tareas');
    }
};
