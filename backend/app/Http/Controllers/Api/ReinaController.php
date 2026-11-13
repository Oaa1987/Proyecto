<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReinaRequest;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ReinaController extends Controller
{
    /**
     * Registra una reina nueva en la colmena (RF-17). La que estaba activa pasa al historial.
     */
    public function store(StoreReinaRequest $request, Colmena $colmena): JsonResponse
    {
        $reina = DB::transaction(function () use ($request, $colmena) {
            // Solo puede haber una reina activa: la anterior se retira con la fecha de hoy
            $colmena->reinas()->where('activa', true)->update(['activa' => false, 'fecha_retirada' => today()->toDateString()]);

            return $colmena->reinas()->create($request->validated());
        });

        // refresh() relee la fila para incluir activa = true y el origen por defecto
        return response()->json($reina->refresh(), 201);
    }
}
