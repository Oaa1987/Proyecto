<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Colmena;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RevisionController extends Controller
{
    /**
     * Registra una revisión (inspección) de una colmena (FU-08).
     */
    public function store(Request $request, Colmena $colmena)
    {
        // La colmena no tiene dueño directo: es del usuario propietario de su apiario.
        // Si es de otro apicultor, respondemos como si no existiera
        abort_if($colmena->apiario->user()->isNot($request->user()), 404);

        $datos = $request->validate([
            // No se puede registrar una revisión en el futuro
            'fecha' => ['required', 'date', 'before_or_equal:today'],
            'reina_vista' => ['boolean'],
            'hay_puesta' => ['boolean'],
            // Hay colmenas Layens de hasta 20 cuadros o más; 30 deja margen y frena errores de tecleo
            'cuadros_cria' => ['nullable', 'integer', 'min:0', 'max:30'],
            'cuadros_miel' => ['nullable', 'integer', 'min:0', 'max:30'],
            // Los mismos valores que los enum de la migración
            'nivel_varroa' => ['nullable', Rule::in(['nulo', 'bajo', 'medio', 'alto'])],
            'temperamento' => ['nullable', Rule::in(['tranquila', 'normal', 'agresiva'])],
            'estado_general' => ['sometimes', Rule::in(['bueno', 'regular', 'malo'])],
            'observaciones' => ['nullable', 'string', 'max:2000'],
        ], [
            'fecha.before_or_equal' => 'La fecha de la revisión no puede ser posterior a hoy.',
        ]);

        // La relación pone el colmena_id
        $revision = $colmena->revisiones()->create($datos);

        // refresh() relee la fila para incluir los valores por defecto (reina_vista, estado_general...)
        return response()->json($revision->refresh(), 201);
    }
}
