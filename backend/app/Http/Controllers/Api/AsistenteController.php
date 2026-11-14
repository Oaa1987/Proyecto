<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AsistenteIAService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class AsistenteController extends Controller
{
    /**
     * Responde a una pregunta de apicultura (RF-30).
     * Laravel crea el servicio y nos lo pasa como parámetro (inyección de dependencias).
     */
    public function __invoke(Request $request, AsistenteIAService $asistente)
    {
        // Mismo límite que el maxLength del textarea del frontend
        $datos = $request->validate([
            'pregunta' => ['required', 'string', 'max:1000'],
        ]);

        try {
            $respuesta = $asistente->preguntar($datos['pregunta'], $asistente->resumenDe($request->user()));
        } catch (Throwable $e) {
            // El detalle técnico va al log (storage/logs/laravel.log); al usuario, un mensaje claro
            Log::error('Asistente IA: '.$e->getMessage());

            return response()->json([
                'message' => 'El asistente no está disponible ahora mismo. Inténtalo de nuevo en unos minutos.',
            ], 503);
        }

        // Guardamos solo las consultas respondidas; la relación pone el user_id
        $request->user()->consultasIa()->create([
            'pregunta' => $datos['pregunta'],
            'respuesta' => $respuesta,
        ]);

        return response()->json([
            'respuesta' => $respuesta,
        ]);
    }

    /**
     * Consultas anteriores del usuario, de la más reciente a la más antigua (RF-32).
     */
    public function historial(Request $request): JsonResponse
    {
        // shortcut: solo las 20 últimas; si un usuario necesita más, paginar con ->paginate()
        $consultas = $request->user()->consultasIa()
            ->latest()
            ->limit(20)
            ->get(['id', 'pregunta', 'respuesta', 'created_at']);

        return response()->json($consultas);
    }
}
