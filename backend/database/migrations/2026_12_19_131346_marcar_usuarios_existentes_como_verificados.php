<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Las cuentas anteriores a la verificación del email se dan por confirmadas:
     * nadie se lo pidió al registrarse y las de demostración (.test) no reciben correo.
     */
    public function up(): void
    {
        DB::table('users')->whereNull('email_verified_at')->update(['email_verified_at' => now()]);
    }

    /**
     * No se deshace: ya no se sabe qué cuentas estaban sin confirmar.
     */
    public function down(): void
    {
        //
    }
};
