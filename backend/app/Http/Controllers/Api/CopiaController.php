<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ApiarioResource;
use App\Models\Colmena;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CopiaController extends Controller
{
    /**
     * Todos los apiarios del usuario con sus colmenas y sus historiales, en una sola petición:
     * el navegador los guarda para poder verlos sin conexión.
     */
    public function __invoke(Request $request): AnonymousResourceCollection
    {
        return ApiarioResource::collection(
            $request->user()->apiarios()
                ->withCount('colmenas')
                ->with(['colmenas' => fn ($consulta) => $consulta->orderBy('codigo')->with(Colmena::historial())])
                ->orderBy('nombre')
                ->get()
        );
    }
}
