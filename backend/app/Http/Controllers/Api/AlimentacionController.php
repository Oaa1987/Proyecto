<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAlimentacionesApiarioRequest;
use App\Http\Requests\StoreAlimentacionRequest;
use App\Http\Requests\UpdateAlimentacionRequest;
use App\Http\Resources\AlimentacionResource;
use App\Models\Alimentacion;
use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AlimentacionController extends Controller
{
    public function store(StoreAlimentacionRequest $request, Colmena $colmena): JsonResponse
    {
        // Si este envío ya se guardó, createOrFirst devuelve aquella alimentación
        $alimentacion = $colmena->alimentaciones()->createOrFirst(['envio_id' => $request->validated('envio_id')], $request->validated());

        // 201 si es nueva, 200 si ya estaba
        return AlimentacionResource::make($alimentacion->refresh())->response();
    }

    /**
     * Registra la misma alimentación en varias colmenas del apiario a la vez.
     */
    public function storeVarias(StoreAlimentacionesApiarioRequest $request, Apiario $apiario): JsonResponse
    {
        // Los datos de la alimentación, sin la lista de colmenas (no es una columna de la tabla)
        $datos = $request->safe()->except('colmenas');

        // O se crean todas o ninguna: si falla una a mitad, se deshacen las anteriores
        $alimentaciones = DB::transaction(fn () => $apiario->colmenas()
            ->whereIn('id', $request->validated('colmenas'))
            ->get()
            ->map(fn (Colmena $colmena) => $colmena->alimentaciones()->create($datos)->refresh()));

        return AlimentacionResource::collection($alimentaciones)->response()->setStatusCode(201);
    }

    /**
     * Corrige una alimentación (un error al teclear la fecha, la cantidad...).
     */
    public function update(UpdateAlimentacionRequest $request, Alimentacion $alimentacion): AlimentacionResource
    {
        $alimentacion->update($request->validated());

        return AlimentacionResource::make($alimentacion);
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
