<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRevisionRequest;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;

class RevisionController extends Controller
{
    /**
     * Registra una revisión (inspección) de una colmena (FU-08).
     */
    public function store(StoreRevisionRequest $request, Colmena $colmena): JsonResponse
    {
        $datos = $request->validated();

        // La relación pone el colmena_id
        $revision = $colmena->revisiones()->create($datos);

        // refresh() relee la fila para incluir los valores por defecto (reina_vista, estado_general...)
        return response()->json($revision->refresh(), 201);
    }
}
