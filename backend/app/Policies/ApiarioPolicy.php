<?php

namespace App\Policies;

use App\Models\Apiario;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ApiarioPolicy
{
    /**
     * Ver un apiario: solo su dueño. Al resto se le responde 404, como si no existiera,
     * para no revelar que ese apiario está en la base de datos.
     */
    public function view(User $user, Apiario $apiario): Response
    {
        return $apiario->user()->is($user) ? Response::allow() : Response::denyAsNotFound();
    }

    /**
     * Editar un apiario, o añadirle colmenas y tratamientos: la misma regla que para verlo.
     */
    public function update(User $user, Apiario $apiario): Response
    {
        return $this->view($user, $apiario);
    }

    /**
     * Borrar un apiario: la misma regla (la contraseña la pide DestroyApiarioRequest).
     */
    public function delete(User $user, Apiario $apiario): Response
    {
        return $this->view($user, $apiario);
    }
}
