<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTratamientoRequest;
use App\Models\Colmena;
use App\Models\Tratamiento;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TratamientoController extends Controller
{
    /**
     * Registra un tratamiento sanitario de una colmena (FU-09).
     */
    public function store(StoreTratamientoRequest $request, Colmena $colmena): JsonResponse
    {
        // La relación pone el colmena_id
        $tratamiento = $colmena->tratamientos()->create($request->validated());

        // refresh() relee la fila para incluir el valor por defecto de motivo
        return response()->json($tratamiento->refresh(), 201);
    }

    /**
     * Finaliza un tratamiento en curso poniéndole fecha de fin (RF-22).
     */
    public function finalizar(Request $request, Tratamiento $tratamiento)
    {
        abort_if($tratamiento->colmena->apiario->user()->isNot($request->user()), 404);
        // Un fin previsto futuro sigue "en curso" y se puede adelantar; uno de hoy o pasado ya terminó
        abort_if($tratamiento->fecha_fin && ! $tratamiento->fecha_fin->isFuture(), 422, 'Este tratamiento ya está finalizado.');

        $datos = $request->validate([
            // El inicio no viene en la petición: se compara con el guardado
            'fecha_fin' => ['required', 'date', 'before_or_equal:today', 'after_or_equal:'.$tratamiento->fecha_inicio->toDateString()],
        ], [
            'fecha_fin.before_or_equal' => 'La fecha de fin no puede ser posterior a hoy.',
            'fecha_fin.after_or_equal' => 'La fecha de fin no puede ser anterior a la de inicio.',
        ]);

        $tratamiento->update($datos);

        return response()->json($tratamiento);
    }
}
