<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAlimentacionRequest;
use App\Http\Requests\UpdateAlimentacionRequest;
use App\Models\Alimentacion;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class AlimentacionController extends Controller
{
    public function store(StoreAlimentacionRequest $request, Colmena $colmena): JsonResponse
    {
        $alimentacion = $colmena->alimentaciones()->create($request->validated());

        return response()->json($alimentacion->refresh(), 201);
    }

    /**
     * Corrige una alimentación (un error al teclear la fecha, la cantidad...).
     */
    public function update(UpdateAlimentacionRequest $request, Alimentacion $alimentacion): JsonResponse
    {
        $alimentacion->update($request->validated());

        return response()->json($alimentacion);
    }

    /**
     * Borra una alimentación. Sin contraseña, como la colmena: es un dato pequeño. Si es de otro, 404.
     */
    public function destroy(Alimentacion $alimentacion): Response
    {
        Gate::authorize('update', $alimentacion->colmena);

        $alimentacion->delete();

        return response()->noContent();
    }
}
