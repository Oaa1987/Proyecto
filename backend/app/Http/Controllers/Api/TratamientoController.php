<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndexTratamientosApiarioRequest;
use App\Http\Requests\StoreTratamientoRequest;
use App\Http\Requests\StoreTratamientosApiarioRequest;
use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Tratamiento;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TratamientoController extends Controller
{
    /**
     * Registro de tratamientos de un apiario en un periodo (RF-28), para imprimir o guardar en PDF.
     */
    public function index(IndexTratamientosApiarioRequest $request, Apiario $apiario): JsonResponse
    {
        $desde = $request->validated('desde');
        $hasta = $request->validated('hasta');

        $tratamientos = $apiario->tratamientos()
            ->with('colmena:id,codigo')
            // Un tratamiento entra si se solapa con el periodo: empezó antes de que acabe
            // y no había terminado cuando empezó (sin fin = sigue en curso)
            ->when($hasta, fn ($consulta) => $consulta->where('fecha_inicio', '<=', $hasta))
            ->when($desde, fn ($consulta) => $consulta->where(fn ($fin) => $fin->whereNull('fecha_fin')->orWhere('fecha_fin', '>=', $desde)))
            ->orderBy('fecha_inicio')
            ->get();

        return response()->json($tratamientos);
    }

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
     * Registra el mismo tratamiento en varias colmenas del apiario a la vez (RF-21).
     */
    public function storeVarias(StoreTratamientosApiarioRequest $request, Apiario $apiario): JsonResponse
    {
        // Los datos del tratamiento, sin la lista de colmenas (no es una columna de la tabla)
        $datos = $request->safe()->except('colmenas');

        // O se crean todos o ninguno: si falla uno a mitad, se deshacen los anteriores
        $tratamientos = DB::transaction(fn () => $apiario->colmenas()
            ->whereIn('id', $request->validated('colmenas'))
            ->get()
            ->map(fn (Colmena $colmena) => $colmena->tratamientos()->create($datos)));

        return response()->json($tratamientos, 201);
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
