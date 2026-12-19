<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Correo de bienvenida, con el enlace para confirmar el email.
 */
class Bienvenida extends Notification
{
    /**
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        // Cualquiera puede registrarse con el email de otra persona: si el nombre lleva algo más que letras
        // (un enlace, un teléfono, Markdown), no se pone, para que nadie envíe publicidad con nuestro correo
        $nombre = preg_match("/^[\p{L}\p{M} '’-]{1,40}$/u", $notifiable->name) ? ", {$notifiable->name}" : '';

        return (new MailMessage)
            ->subject('Tu cuenta de Nectara ya está lista')
            ->greeting("¡Te damos la bienvenida a la colmena{$nombre}! 🐝")
            ->line('Tu cuenta se ha creado correctamente. Desde hoy, el cuaderno de tus colmenas cabe en el bolsillo.')
            ->line('Confirma tu email con el botón de abajo. El enlace caduca en 24 horas; si se te pasa, puedes pedir otro desde la aplicación.')
            ->line('Para empezar:')
            ->line('1. **Crea tu apiario** y añade sus colmenas.')
            ->line('2. **Anota la primera revisión**: reina, varroa, alimentación…')
            ->line('3. **Pregunta a MaIA**, la asistente que responde con los datos de tus colmenas.')
            ->action('Confirmar mi email', $notifiable->enlaceVerificacion())
            ->line('Si no has creado tú esta cuenta, alguien ha usado tu email: no pulses el botón. Elige una contraseña nueva en «¿Has olvidado la contraseña?» y elimina la cuenta desde tu perfil.')
            ->salutation('Que tengas buena cosecha, el equipo de Nectara');
    }
}
