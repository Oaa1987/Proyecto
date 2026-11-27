<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreColmenaRequest;
use App\Http\Requests\UpdateColmenaRequest;
use App\Http\Resources\ColmenaResource;
use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ColmenaController extends Controller
{
    public function show(Colmena $colmena): ColmenaResource
    {
        // La regla está en ColmenaPolicy::view: el dueño es el de su apiario; si es de otro, 404
        Gate::authorize('view', $colmena);

        // Con su apiario (para el enlace de vuelta) y los historiales, del más reciente al más antiguo
        return ColmenaResource::make($colmena->load([
            'apiario:id,nombre',
            'revisiones' => fn ($consulta) => $consulta->orderByDesc('fecha')->orderByDesc('id'),
            'tratamientos' => fn ($consulta) => $consulta->orderByDesc('fecha_inicio')->orderByDesc('id'),
            'alimentaciones' => fn ($consulta) => $consulta->orderByDesc('fecha')->orderByDesc('id'),
            // La activa primero; después las anteriores, de la más joven a la más vieja (RF-18)
            'reinas' => fn ($consulta) => $consulta->orderByDesc('activa')->orderByDesc('anio_nacimiento')->orderByDesc('id'),
        ]));

    }

    public function store(StoreColmenaRequest $request, Apiario $apiario): JsonResponse
    {
        $datos = $request->validated();

        // La relación pone el apiario_id; el estado queda en 'activa' por defecto
        $colmena = $apiario->colmenas()->create($datos);

        // refresh() relee la fila de la BD para incluir el estado que pone el valor por defecto
        return ColmenaResource::make($colmena->refresh())->response()->setStatusCode(201);

    }

    public function update(UpdateColmenaRequest $request, Colmena $colmena): ColmenaResource
    {
        $colmena->update($request->validated());

        return ColmenaResource::make($colmena);
    }

    public function destroy(Colmena $colmena): Response
    {
        Gate::authorize('delete', $colmena);

        $colmena->delete();

        return response()->noContent();
    }
}
