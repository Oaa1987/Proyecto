<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\QuedaPocoEnLaBase;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class EnviarAvisosBase extends Command
{
    /**
     * @var string
     */
    protected $signature = 'base:avisos';

    /**
     * @var string
     */
    protected $description = 'Manda un correo con el material de la Base que se acaba a quien lo ha pedido (cada lunes a las 7:30)';

    public function handle(): int
    {
        $enviados = 0;
        $fallos = 0;

        // shortcut: se envía en el momento, uno tras otro; con muchos usuarios, ShouldQueue en la notificación
        // Solo con el email confirmado: así no se manda nada a un correo que quizá no es suyo
        User::where('avisos_base', true)->whereNotNull('email_verified_at')->lazyById()->each(function (User $user) use (&$enviados, &$fallos): void {
            $bajos = $user->materiales()->bajos()->orderBy('nombre')->orderBy('medida')->get();

            if ($bajos->isEmpty()) {
                return;
            }

            try {
                $user->notify(new QuedaPocoEnLaBase($bajos));
                $enviados++;
            } catch (Throwable $e) {
                // Si falla con uno, se apunta y se sigue con los demás
                $fallos++;
                Log::error("Avisos de la Base (usuario {$user->id}): ".$e->getMessage());
            }
        });

        $this->info("Correos enviados: {$enviados}. Usuarios con error: {$fallos}.");

        return self::SUCCESS;
    }
}
