<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Colmena;
use App\Models\Tratamiento;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TratamientoController extends Controller
{
    /**
     * Registra un tratamiento sanitario de una colmena (FU-09).
     */
    public function store(Request $request, Colmena $colmena)
    {
        // Igual que en las revisiones: si la colmena es de otro apicultor, como si no existiera
        abort_if($colmena->apiario->user()->isNot($request->user()), 404);

        $datos = $request->validate([
            'producto' => ['required', 'string', 'max:100'],
            'materia_activa' => ['nullable', 'string', 'max:100'],
            // Los mismos valores que el enum de la migración
            'motivo' => ['sometimes', Rule::in(['varroa', 'nosemosis', 'loque', 'otro'])],
            'dosis' => ['nullable', 'string', 'max:50'],
            'fecha_inicio' => ['required', 'date', 'before_or_equal:today'],
            // Sin fecha de fin o con un fin previsto futuro = en curso; no puede ser anterior al inicio
            'fecha_fin' => ['nullable', 'date', 'after_or_equal:fecha_inicio'],
            'observaciones' => ['nullable', 'string', 'max:2000'],
        ], [
            'fecha_inicio.before_or_equal' => 'La fecha de inicio no puede ser posterior a hoy.',
            'fecha_fin.after_or_equal' => 'La fecha de fin no puede ser anterior a la de inicio.',
        ]);

        // La relación pone el colmena_id
        $tratamiento = $colmena->tratamientos()->create($datos);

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
