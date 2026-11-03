<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ResumenController extends Controller
{
    /**
     * Cifras para las tarjetas del panel (RF-29). Solo cuenta los datos del usuario del token.
     */
    public function __invoke(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'apiarios' => $user->apiarios()->count(),

            'colmenas' => $user->colmenas()->count(),

            'activas' => $user->colmenas()->where('estado', 'activa')->count(),
        ]);
    }
}
