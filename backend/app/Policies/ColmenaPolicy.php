<?php

namespace App\Policies;

use App\Models\Colmena;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ColmenaPolicy
{
    public function update(User $user, Colmena $colmena): Response
    {

        return $colmena->apiario->user()->is($user) ? Response::allow() : Response::denyAsNotFound();

    }

    /**
     * Cuidar una colmena (tratarla o alimentarla): tiene que ser tuya y seguir viva en tu apiario.
     */
    public function cuidar(User $user, Colmena $colmena): Response
    {
        // Primero la misma comprobación de dueño (404 si es de otro)
        $esDelUsuario = $this->update($user, $colmena);
        if ($esDelUsuario->denied()) {
            return $esDelUsuario;
        }

        return in_array($colmena->estado, ['muerta', 'vendida'], true)
            ? Response::deny('Una colmena muerta o vendida no admite tratamientos ni alimentaciones.')
            : Response::allow();
    }
}
