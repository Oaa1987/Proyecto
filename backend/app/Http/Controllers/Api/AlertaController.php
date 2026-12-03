<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tratamiento;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertaController extends Controller
{
    /** Días sin revisar a partir de los que una colmena avisa. */
    public const DIAS_SIN_REVISAR = 30;

    /** Años de una reina a partir de los que conviene cambiarla. */
    public const ANIOS_REINA_VIEJA = 3;

    /** Orden en el que se muestran: primero lo urgente. */
    private const ORDEN = ['alta' => 0, 'media' => 1, 'baja' => 2];

    /**
     * Avisos del panel: lo que el apicultor debería mirar hoy. Solo con los datos del usuario del token.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $alertas = [
            ...$this->deLasColmenas($user),
            ...$this->deLasTareas($user),
            ...$this->deLosTratamientos($user),
        ];

        // usort es estable: dentro del mismo nivel se mantiene el orden de arriba
        usort($alertas, fn (array $a, array $b): int => self::ORDEN[$a['nivel']] <=> self::ORDEN[$b['nivel']]);

        return response()->json($alertas);
    }

    /**
     * Colmenas vivas (activas o huérfanas): huérfana, sin revisar, varroa, mal estado, sin reina ni puesta y reina vieja.
     *
     * @return list<array{tipo: string, nivel: string, apiario: ?string, colmena: ?string, texto: string, enlace: string}>
     */
    private function deLasColmenas(User $user): array
    {
        $alertas = [];

        // with(): tres consultas en total, no tres por colmena (evita N+1)
        $colmenas = $user->colmenas()
            ->whereIn('estado', ['activa', 'huerfana'])
            ->with(['apiario:id,nombre', 'ultimaRevision', 'reinaActiva'])
            ->orderBy('colmenas.id')
            ->get();

        foreach ($colmenas as $colmena) {
            // Apiario y colmena van en sus propias columnas de la tabla: el texto no los repite
            $donde = [$colmena->apiario->nombre, $colmena->codigo, '/colmenas/'.$colmena->id];
            $revision = $colmena->ultimaRevision;
            $huerfana = $colmena->estado === 'huerfana';

            if ($huerfana) {
                $alertas[] = $this->alerta('huerfana', 'alta', 'Está huérfana: necesita una reina.', ...$donde);
            }

            if (! $revision) {
                $alertas[] = $this->alerta('sin_revisar', 'alta', 'No se ha revisado nunca.', ...$donde);
            } elseif ($revision->fecha->lt(today()->subDays(self::DIAS_SIN_REVISAR))) {
                $dias = (int) $revision->fecha->diffInDays(today());
                $alertas[] = $this->alerta('sin_revisar', 'alta', "Lleva {$dias} días sin revisar.", ...$donde);
            }

            if ($revision?->nivel_varroa === 'alto') {
                $alertas[] = $this->alerta('varroa_alta', 'alta', 'Varroa alta en la última revisión.', ...$donde);
            }

            if ($revision?->estado_general === 'malo') {
                $alertas[] = $this->alerta('estado_malo', 'media', 'La última revisión la dejó en mal estado.', ...$donde);
            }

            // Si ya está marcada como huérfana, este aviso repetiría el anterior
            if ($revision && ! $huerfana && ! $revision->reina_vista && ! $revision->hay_puesta) {
                $alertas[] = $this->alerta('sin_reina_ni_puesta', 'media', 'En la última revisión no se vio la reina ni puesta: puede estar huérfana.', ...$donde);
            }

            $nacimiento = $colmena->reinaActiva?->anio_nacimiento;
            if ($nacimiento && today()->year - (int) $nacimiento >= self::ANIOS_REINA_VIEJA) {
                $anios = today()->year - (int) $nacimiento;
                $alertas[] = $this->alerta('reina_vieja', 'baja', "La reina tiene {$anios} años: conviene cambiarla.", ...$donde);
            }
        }

        return $alertas;
    }

    /**
     * Un solo aviso con cuántas tareas sin hacer tienen fecha de hoy o anterior.
     *
     * @return list<array{tipo: string, nivel: string, apiario: ?string, colmena: ?string, texto: string, enlace: string}>
     */
    private function deLasTareas(User $user): array
    {
        $vencidas = $user->tareas()->where('hecha', false)->where('fecha', '<=', today()->toDateString())->count();

        if ($vencidas === 0) {
            return [];
        }

        $texto = $vencidas === 1 ? 'Tienes 1 tarea vencida o para hoy.' : "Tienes {$vencidas} tareas vencidas o para hoy.";

        return [$this->alerta('tareas_vencidas', 'alta', $texto, null, null, '/asistente-ia')];
    }

    /**
     * Tratamientos que terminan entre hoy y dentro de 3 días: hay que acordarse de retirarlos.
     *
     * @return list<array{tipo: string, nivel: string, apiario: ?string, colmena: ?string, texto: string, enlace: string}>
     */
    private function deLosTratamientos(User $user): array
    {
        $tratamientos = Tratamiento::whereHas('colmena.apiario', fn ($query) => $query->where('user_id', $user->id))
            ->whereBetween('fecha_fin', [today()->toDateString(), today()->addDays(3)->toDateString()])
            ->with('colmena.apiario:id,nombre')
            ->orderBy('fecha_fin')
            ->get();

        return $tratamientos->map(function (Tratamiento $tratamiento): array {
            $colmena = $tratamiento->colmena;
            $cuando = match (true) {
                $tratamiento->fecha_fin->isToday() => 'hoy',
                $tratamiento->fecha_fin->isTomorrow() => 'mañana',
                default => 'el '.$tratamiento->fecha_fin->format('d/m'),
            };

            return $this->alerta(
                'tratamiento_termina',
                'media',
                "El tratamiento {$tratamiento->producto} termina {$cuando}: recuerda retirarlo.",
                $colmena->apiario->nombre,
                $colmena->codigo,
                '/colmenas/'.$colmena->id,
            );
        })->all();
    }

    /**
     * apiario y colmena son null en las alertas que no son de una colmena (las tareas).
     *
     * @return array{tipo: string, nivel: string, apiario: ?string, colmena: ?string, texto: string, enlace: string}
     */
    private function alerta(string $tipo, string $nivel, string $texto, ?string $apiario, ?string $colmena, string $enlace): array
    {
        return ['tipo' => $tipo, 'nivel' => $nivel, 'apiario' => $apiario, 'colmena' => $colmena, 'texto' => $texto, 'enlace' => $enlace];
    }
}
