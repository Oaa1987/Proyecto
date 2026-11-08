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
}
