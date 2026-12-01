<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GenerarTareasRequest;
use App\Http\Requests\UpdateTareaRequest;
use App\Http\Requests\UpdateTareasAutomaticasRequest;
use App\Http\Resources\TareaResource;
use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Tarea;
use App\Services\AsistenteIAService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Throwable;

class TareaController extends Controller
{
    // Con su colmena y el apiario de esta, para enseñar "S-01 · Apiario do Souto" y enlazar a la ficha
    private const CON_COLMENA = ['colmena:id,apiario_id,codigo', 'colmena.apiario:id,nombre'];

    /**
     * Tareas del usuario: todas las pendientes (por apiario y colmena), las 10 últimas hechas
     * y si tiene encendidas las tareas automáticas de los lunes.
     */
    public function index(Request $request): JsonResponse
    {
        $tareas = $request->user()->tareas()->with(self::CON_COLMENA);

        return response()->json([
            // Por apiario y colmena (subconsultas: sin join, el select sigue siendo solo de tareas).
            // Las tareas sin colmena van al final; dentro de una colmena, por fecha y las sin fecha al final
            'pendientes' => TareaResource::collection((clone $tareas)->where('hecha', false)
                ->orderByRaw('colmena_id is null')
                ->orderBy(Apiario::select('nombre')
                    ->join('colmenas', 'colmenas.apiario_id', 'apiarios.id')
                    ->whereColumn('colmenas.id', 'tareas.colmena_id'))
                ->orderBy(Colmena::select('codigo')->whereColumn('colmenas.id', 'tareas.colmena_id'))
                ->orderByRaw('fecha is null')->orderBy('fecha')->oldest('id')->get()),
            // shortcut: solo las 10 últimas hechas; si hiciera falta un historial completo, paginar
            'hechas' => TareaResource::collection((clone $tareas)->where('hecha', true)->latest('updated_at')->limit(10)->get()),
            'automaticas' => $request->user()->tareas_automaticas,
        ]);
    }

    /**
     * MaIA propone tareas a partir de la petición y de los datos del usuario, y se guardan.
     * Se añaden a las que ya tiene: las que no quiera, las borra él.
     */
    public function generar(GenerarTareasRequest $request, AsistenteIAService $asistente): JsonResponse
    {
        // Se comprueba antes de llamar a la IA, para no gastarla en tareas que no se van a guardar
        if ($asistente->huecoParaTareas($request->user()) === 0) {
            return response()->json([
                'message' => 'Ya tienes '.AsistenteIAService::MAXIMO_PENDIENTES.' tareas pendientes. Marca como hechas o borra algunas antes de pedir más.',
            ], 422);
        }

        if (! $request->user()->gastarUsoIa()) {
            return response()->json(['message' => AsistenteIAService::MENSAJE_SIN_USOS], 403);
        }

        try {
            $tareas = $asistente->generarTareas(
                $request->user(),
                $request->validated('peticion') ?: AsistenteIAService::PETICION_POR_DEFECTO,
            );
        } catch (Throwable $e) {
            $request->user()->devolverUsoIa();
            // El detalle técnico va al log; al usuario, un mensaje claro
            Log::error('Tareas IA: '.$e->getMessage());

            return response()->json([
                'message' => 'MaIA no ha podido preparar las tareas ahora mismo. Inténtalo de nuevo en unos minutos.',
            ], 503);
        }

        return TareaResource::collection($tareas->load(self::CON_COLMENA))->response()->setStatusCode(201);
    }

    /**
     * Enciende o apaga las tareas que MaIA prepara sola cada lunes (comando tareas:semanales).
     */
    public function automaticas(UpdateTareasAutomaticasRequest $request): JsonResponse
    {
        // Asignado a mano y no por $fillable: así ningún otro formulario de la cuenta puede cambiarlo
        $user = $request->user();
        $user->tareas_automaticas = $request->validated('activas');
        $user->save();

        return response()->json(['automaticas' => $user->tareas_automaticas]);
    }

    /**
     * Marca la tarea como hecha o la devuelve a pendientes.
     */
    public function update(UpdateTareaRequest $request, Tarea $tarea): TareaResource
    {
        $tarea->update($request->validated());

        return TareaResource::make($tarea->load(self::CON_COLMENA));
    }

    public function destroy(Tarea $tarea): Response
    {
        // Solo su dueño; si es de otro, 404 (TareaPolicy)
        Gate::authorize('delete', $tarea);

        $tarea->delete();

        return response()->noContent();
    }
}
