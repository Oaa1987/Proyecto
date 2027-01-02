<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\InterpretarRevisionRequest;
use App\Http\Requests\PreguntarAsistenteRequest;
use App\Services\AsistenteIAService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Throwable;

class AsistenteController extends Controller
{
    /**
     * Responde a una pregunta de apicultura (RF-30).
     * Laravel crea el servicio y nos lo pasa como parámetro (inyección de dependencias).
     */
    public function __invoke(PreguntarAsistenteRequest $request, AsistenteIAService $asistente): JsonResponse
    {
        $datos = $request->validated();
        $user = $request->user();

        if (! $user->gastarUsoIa()) {
            return response()->json(['message' => AsistenteIAService::MENSAJE_SIN_USOS], 403);
        }

        try {
            $respuesta = $asistente->preguntar(
                $datos['pregunta'],
                $asistente->resumenDe($user)."\n\nInventario de la Base:\n".$asistente->inventarioDe($user)
            );
        } catch (Throwable $e) {
            $user->devolverUsoIa();
            // El detalle técnico va al log (storage/logs/laravel.log); al usuario, un mensaje claro
            Log::error('Asistente IA: '.$e->getMessage());

            return response()->json([
                'message' => 'El asistente no está disponible ahora mismo. Inténtalo de nuevo en unos minutos.',
            ], 503);
        }

        // Guardamos solo las consultas respondidas; la relación pone el user_id
        $consulta = $request->user()->consultasIa()->create([
            'pregunta' => $datos['pregunta'],
            'respuesta' => $respuesta,
        ]);

        // El id deja borrarla desde la página sin tener que recargar el historial
        return response()->json([
            'id' => $consulta->id,
            'respuesta' => $respuesta,
        ]);
    }

    /**
     * Interpreta una revisión dictada por voz y devuelve la propuesta SIN guardarla:
     * el usuario la confirma en la página y se guarda con la ruta normal de revisiones.
     */
    public function revision(InterpretarRevisionRequest $request, AsistenteIAService $asistente): JsonResponse
    {
        $user = $request->user();

        if (! $user->gastarUsoIa()) {
            return response()->json(['message' => AsistenteIAService::MENSAJE_SIN_USOS], 403);
        }

        try {
            $propuesta = $asistente->interpretarRevision($request->validated('dictado'), $user);
        } catch (Throwable $e) {
            $user->devolverUsoIa();
            Log::error('Asistente IA (revisión dictada): '.$e->getMessage());

            return response()->json([
                'message' => 'MaIA no ha podido entender la revisión ahora mismo. Inténtalo de nuevo en unos minutos.',
            ], 503);
        }

        // Con sus colmenas, para el desplegable si MaIA no reconoce la colmena o el usuario la cambia
        $colmenas = $user->colmenas()->with('apiario:id,nombre')->orderBy('codigo')->get(['colmenas.id', 'colmenas.apiario_id', 'codigo'])
            ->map(fn ($colmena) => ['id' => $colmena->id, 'codigo' => $colmena->codigo, 'apiario' => $colmena->apiario->nombre]);

        return response()->json(['propuesta' => $propuesta, 'colmenas' => $colmenas]);
    }

    /**
     * Consultas anteriores del usuario, de la más reciente a la más antigua (RF-32).
     */
    public function historial(Request $request): JsonResponse
    {
        // Solo las 10 últimas: la página no enseña más (shortcut: si hiciera falta ver más, paginar con ->paginate())
        $consultas = $request->user()->consultasIa()
            ->latest()
            ->limit(10)
            ->get(['id', 'pregunta', 'respuesta', 'created_at']);

        return response()->json($consultas);
    }

    /**
     * Borra una consulta del historial. Se busca solo entre las del usuario: si es de otro, 404.
     */
    public function destroy(Request $request, int $consultaId): Response
    {
        $request->user()->consultasIa()->findOrFail($consultaId)->delete();

        return response()->noContent();
    }
}
