<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLAS = ['revisiones', 'tratamientos', 'alimentaciones'];

    /**
     * Identificador que el navegador da a cada envío: si lo repite al volver la red, no se guarda dos veces.
     * Único por colmena y no en toda la tabla: así el envío de un usuario nunca choca con el de otro.
     * Los registros sin identificador (NULL) no chocan entre sí.
     */
    public function up(): void
    {
        foreach (self::TABLAS as $tabla) {
            Schema::table($tabla, function (Blueprint $table) {
                $table->uuid('envio_id')->nullable()->after('observaciones');
                $table->unique(['colmena_id', 'envio_id']);
            });
        }
    }

    public function down(): void
    {
        foreach (self::TABLAS as $tabla) {
            Schema::table($tabla, function (Blueprint $table) {
                $table->dropUnique(['colmena_id', 'envio_id']);
                $table->dropColumn('envio_id');
            });
        }
    }
};
