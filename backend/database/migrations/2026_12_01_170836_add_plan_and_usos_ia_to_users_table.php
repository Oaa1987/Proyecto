<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Plan de la cuenta (gratis o premium, lo cambia el admin) y cuántas veces ha usado MaIA.
     * Las cuentas que ya existen quedan en gratis y con el contador a cero.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('plan', 10)->default('gratis')->after('rol');
            $table->unsignedSmallInteger('usos_ia')->default(0)->after('plan');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['plan', 'usos_ia']);
        });
    }
};
