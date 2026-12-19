<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\AsistenteIAService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class GenerarTareasSemanales extends Command
{
    /**
     * @var string
     */
    protected $signature = 'tareas:semanales';

    /**
     * @var string
     */
    protected $description = 'MaIA prepara las tareas de la semana a los usuarios que lo han pedido (cada lunes a las 7:00)';

    public function handle(AsistenteIAService $asistente): int
    {
        $creadas = 0;
        $fallos = 0;

        // shortcut: una llamada a la IA tras otra (unos 30 s cada una); con muchos usuarios, pasarlo a una cola con un job por usuario
        // Solo apicultores: si a alguien con el interruptor encendido se le hace admin, MaIA deja de recibir sus datos.
        // Y solo con el email confirmado, como en las rutas de MaIA (aquí no hay petición que pase por el Gate "usar-maia")
        User::where('tareas_automaticas', true)->where('rol', 'apicultor')->whereNotNull('email_verified_at')->lazyById()->each(function (User $user) use ($asistente, &$creadas, &$fallos): void {
            // Cuenta como un uso de MaIA: una cuenta gratis que ya los ha gastado se queda sin las de esta semana.
            // Con el tope de pendientes lleno no se llama a la IA, así que tampoco se gasta el uso
            if ($asistente->huecoParaTareas($user) === 0 || ! $user->gastarUsoIa()) {
                return;
            }

            try {
                $creadas += $asistente->generarTareas($user, '¿Qué tareas tengo que hacer esta semana en mis colmenas?')->count();
            } catch (Throwable $e) {
                $user->devolverUsoIa();
                // Si falla con uno, se apunta y se sigue con los demás
                $fallos++;
                Log::error("Tareas semanales (usuario {$user->id}): ".$e->getMessage());
            }
        });

        $this->info("Tareas creadas: {$creadas}. Usuarios con error: {$fallos}.");

        return self::SUCCESS;
    }
}
