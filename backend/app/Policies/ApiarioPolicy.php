<?php

namespace App\Policies;

use App\Models\Apiario;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ApiarioPolicy
{
    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Apiario $apiario): Response
    {
        return $apiario->user()->is($user) ? Response::allow() : Response::denyAsNotFound();

    }
}
