<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateColmenaRequest;
use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class ColmenaController extends Controller
{
    public function show(Request $request, Colmena $colmena)
    {
        // El dueño de la colmena es el de su apiario; si es de otro, como si no existiera
        abort_if($colmena->apiario->user()->isNot($request->user()), 404);

        // Con su apiario (para el enlace de vuelta) y los historiales, del más reciente al más antiguo
        return $colmena->load([
            'apiario:id,nombre',
            'revisiones' => fn ($consulta) => $consulta->orderByDesc('fecha')->orderByDesc('id'),
            'tratamientos' => fn ($consulta) => $consulta->orderByDesc('fecha_inicio')->orderByDesc('id'),
            'alimentaciones' => fn ($consulta) => $consulta->orderByDesc('fecha')->orderByDesc('id'),
            // La activa primero; después las anteriores, de la más joven a la más vieja (RF-18)
            'reinas' => fn ($consulta) => $consulta->orderByDesc('activa')->orderByDesc('anio_nacimiento')->orderByDesc('id'),
        ]);

    }

    public function store(Request $request, Apiario $apiario)
    {
        // Un apicultor no puede añadir colmenas a apiarios de otro: respondemos como si no existiera
        abort_if($apiario->user()->isNot($request->user()), 404);

        $datos = $request->validate([
            'codigo' => [
                'required', 'string', 'max:30',
                // Único, pero solo entre las colmenas del mismo apiario
                Rule::unique('colmenas')->where('apiario_id', $apiario->id),
            ],
            // Los mismos valores que el enum de la migración
            'tipo' => ['required', Rule::in(['layens', 'langstroth', 'dadant', 'perfeccion', 'otro'])],
            'fecha_alta' => ['nullable', 'date'],
            'notas' => ['nullable', 'string', 'max:2000'],
        ], [
            'codigo.unique' => 'Ya hay una colmena con ese código en este apiario.',
        ]);

        // La relación pone el apiario_id; el estado queda en 'activa' por defecto
        $colmena = $apiario->colmenas()->create($datos);

        // refresh() relee la fila de la BD para incluir el estado que pone el valor por defecto
        return response()->json($colmena->refresh(), 201);

    }

    public function update(UpdateColmenaRequest $request, Colmena $colmena): JsonResponse
    {
        $colmena->update($request->validated());

        return response()->json($colmena);
    }

    public function destroy(Colmena $colmena): Response
    {
        Gate::authorize('update', $colmena);

        $colmena->delete();

        return response()->noContent();
    }
}
