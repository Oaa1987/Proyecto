<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReinaRequest;
use App\Http\Requests\UpdateReinaRequest;
use App\Http\Resources\ReinaResource;
use App\Models\Colmena;
use App\Models\Reina;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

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
        return ReinaResource::make($reina->refresh())->response()->setStatusCode(201);
    }

    /**
     * Corrige los datos de una reina (un error al teclear el año, el color...).
     */
    public function update(UpdateReinaRequest $request, Reina $reina): ReinaResource
    {
        $reina->update($request->validated());

        return ReinaResource::make($reina);
    }

    /**
     * Borra un registro de reina. Sin contraseña, como la colmena: es un dato pequeño. Si es de otro, 404.
     */
    public function destroy(Reina $reina): Response
    {
        Gate::authorize('update', $reina->colmena);

        // Si era la activa, la colmena se queda sin reina activa: la anterior se retiró por algo y no se reactiva
        $reina->delete();

        return response()->noContent();
    }
}
