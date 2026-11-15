<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tratamiento;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResumenController extends Controller
{
    /**
     * Cifras para las tarjetas del panel (RF-29). Solo cuenta los datos del usuario del token.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'apiarios' => $user->apiarios()->count(),

            'colmenas' => $user->colmenas()->count(),

            'activas' => $user->colmenas()->where('estado', 'activa')->count(),

            // En curso = sin fecha de fin o con la fin en el futuro (igual que al registrar uno)
            'tratamientos_en_curso' => Tratamiento::whereHas('colmena.apiario', fn ($query) => $query->where('user_id', $user->id))
                ->where(fn ($query) => $query->whereNull('fecha_fin')->orWhere('fecha_fin', '>', today()->toDateString()))
                ->count(),

            // Colmenas vivas sin ninguna revisión en los últimos 15 días: las que toca visitar.
            // El panel las separa en "más de 15" y "más de 30" con la fecha de la última revisión
            'sin_revisar' => $user->colmenas()
                ->whereNotIn('estado', ['muerta', 'vendida'])
                ->whereDoesntHave('revisiones', fn ($query) => $query->where('fecha', '>=', today()->subDays(15)->toDateString()))
                // Con su apiario: el código solo es único dentro de cada apiario (puede haber dos C-01)
                ->with('apiario:id,nombre')
                // Fecha de la última revisión en la misma consulta (subconsulta MAX); null si nunca se revisó
                ->withMax('revisiones', 'fecha')
                ->orderBy('codigo')
                ->get(['colmenas.id', 'colmenas.codigo', 'colmenas.apiario_id']),
        ]);
    }
}
