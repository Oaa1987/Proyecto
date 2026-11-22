<?php

namespace App\Policies;

use App\Models\Colmena;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ColmenaPolicy
{
    /**
     * Ver una colmena: solo el dueño de su apiario. Al resto, 404, como si no existiera.
     */
    public function view(User $user, Colmena $colmena): Response
    {
        return $colmena->apiario->user()->is($user) ? Response::allow() : Response::denyAsNotFound();
    }

    /**
     * Editar una colmena o anotarle revisiones: la misma regla que para verla.
     */
    public function update(User $user, Colmena $colmena): Response
    {
        return $this->view($user, $colmena);
    }

    /**
     * Borrar una colmena: la misma regla.
     */
    public function delete(User $user, Colmena $colmena): Response
    {
        return $this->view($user, $colmena);
    }

    /**
     * Cuidar una colmena (tratarla o alimentarla): tiene que ser tuya y seguir viva en tu apiario.
     */
    public function cuidar(User $user, Colmena $colmena): Response
    {
        // Primero la misma comprobación de dueño (404 si es de otro)
        $esDelUsuario = $this->view($user, $colmena);
        if ($esDelUsuario->denied()) {
            return $esDelUsuario;
        }

        return in_array($colmena->estado, ['muerta', 'vendida'], true)
            ? Response::deny('Una colmena muerta o vendida no admite tratamientos ni alimentaciones.')
            : Response::allow();
    }
}
