<?php

namespace App\Policies;

use App\Models\Tarea;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class TareaPolicy
{
    /**
     * Marcar una tarea como hecha o pendiente: solo su dueño. Al resto, 404, como si no existiera.
     */
    public function update(User $user, Tarea $tarea): Response
    {
        return $tarea->user()->is($user) ? Response::allow() : Response::denyAsNotFound();
    }

    /**
     * Borrar una tarea: la misma regla.
     */
    public function delete(User $user, Tarea $tarea): Response
    {
        return $this->update($user, $tarea);
    }
}
