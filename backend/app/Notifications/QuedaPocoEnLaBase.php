<?php

namespace App\Notifications;

use App\Models\Material;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Correo de los lunes con el material de la Base que está en su mínimo o por debajo.
 */
class QuedaPocoEnLaBase extends Notification
{
    /**
     * @param  Collection<int, Material>  $materiales
     */
    public function __construct(public Collection $materiales) {}

    /**
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $correo = (new MailMessage)
            ->subject('Queda poco material en tu Base')
            ->greeting('Queda poco en la Base 🐝')
            ->line('Este material está en su mínimo o por debajo:');

        foreach ($this->materiales as $material) {
            // Sin e(): la plantilla ya escapa cada línea. El correo solo va al dueño del material
            $nombre = trim("{$material->nombre} {$material->medida}");
            $correo->line("- **{$nombre}**: quedan {$material->cantidad} (mínimo {$material->minimo})");
        }

        return $correo
            ->action('Ver la Base', rtrim(config('app.url'), '/').'/base')
            ->line('Para dejar de recibir este aviso, apágalo en la página Base.')
            ->salutation('Que tengas buena cosecha, el equipo de Nectara');
    }
}
