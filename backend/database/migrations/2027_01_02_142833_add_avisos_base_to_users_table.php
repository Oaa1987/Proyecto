<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Si el usuario quiere un correo los lunes con el material de la Base que se acaba.
     * Apagado de entrada: solo recibe correos que ha pedido.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('avisos_base')->default(false)->after('tareas_automaticas');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('avisos_base');
        });
    }
};
