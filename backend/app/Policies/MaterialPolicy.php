<?php

namespace App\Policies;

use App\Models\Material;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class MaterialPolicy
{
    /**
     * Corregir un material o su cantidad: solo su dueño. Al resto, 404, como si no existiera.
     */
    public function update(User $user, Material $material): Response
    {
        return $material->user()->is($user) ? Response::allow() : Response::denyAsNotFound();
    }

    /**
     * Borrar un material: la misma regla.
     */
    public function delete(User $user, Material $material): Response
    {
        return $this->update($user, $material);
    }
}
