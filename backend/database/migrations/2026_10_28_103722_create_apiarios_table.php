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
        Schema::create('apiarios', function (Blueprint $table) {
            $table->id();
            // Si se borra el usuario, se borran sus apiarios (ON DELETE CASCADE)
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('nombre', 100);
            $table->string('ubicacion')->nullable();
            $table->decimal('latitud', 10, 7)->nullable();
            $table->decimal('longitud', 10, 7)->nullable();
            $table->text('descripcion')->nullable();
            $table->timestamps();

            // Un usuario no puede tener dos apiarios con el mismo nombre (RF-08)
            $table->unique(['user_id', 'nombre']);
        });
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('apiarios');
    }
};
