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
        Schema::create('materiales', function (Blueprint $table) {
            $table->id();
            // Al borrar la cuenta se va su inventario
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('grupo', ['colmenar', 'envasado']);
            $table->string('nombre', 100); // libre: "Cuadros", "Botes de cristal"...
            $table->string('medida', 50)->nullable(); // "Layens", "500 g"...
            $table->unsignedInteger('cantidad'); // en unidades enteras
            $table->text('notas')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('materiales');
    }
};
