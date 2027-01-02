<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MaterialResource;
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

            // Lo mismo que marca «Queda poco» en la Base: cantidad en su mínimo o por debajo
            'materiales_bajos' => MaterialResource::collection(
                $user->materiales()->whereNotNull('minimo')->whereColumn('cantidad', '<=', 'minimo')
                    ->orderBy('nombre')->orderBy('medida')->get()
            ),
        ]);
    }
}
