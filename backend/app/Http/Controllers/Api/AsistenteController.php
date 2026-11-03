<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AsistenteIAService;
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
            $respuesta = $asistente->preguntar($datos['pregunta']);
        } catch (Throwable $e) {
            // El detalle técnico va al log (storage/logs/laravel.log); al usuario, un mensaje claro
            Log::error('Asistente IA: '.$e->getMessage());

            return response()->json([
                'message' => 'El asistente no está disponible ahora mismo. Inténtalo de nuevo en unos minutos.',
            ], 503);
        }

        // TODO: guardar la consulta en la tabla consultas_ia. Antes de descomentarlo hacen falta
        // el modelo ConsultaIA (con $table = 'consultas_ia') y la relación consultasIa() en User
        // $request->user()->consultasIa()->create([
        //     'pregunta' => $datos['pregunta'],
        //     'respuesta' => $respuesta,
        // ]);

        return response()->json([
            'respuesta' => $respuesta,
        ]);
    }
}
