<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FinalizarTratamientoRequest;
use App\Http\Requests\IndexTratamientosApiarioRequest;
use App\Http\Requests\StoreTratamientoRequest;
use App\Http\Requests\StoreTratamientosApiarioRequest;
use App\Http\Requests\UpdateTratamientoRequest;
use App\Http\Resources\TratamientoResource;
use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Tratamiento;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class TratamientoController extends Controller
{
    /**
     * Registro de tratamientos de un apiario en un periodo (RF-28), para imprimir o guardar en PDF.
     */
    public function index(IndexTratamientosApiarioRequest $request, Apiario $apiario): AnonymousResourceCollection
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

        return TratamientoResource::collection($tratamientos);
    }

    /**
     * Registra un tratamiento sanitario de una colmena (FU-09).
     */
    public function store(StoreTratamientoRequest $request, Colmena $colmena): JsonResponse
    {
        // La relación pone el colmena_id. Si este envío ya se guardó, createOrFirst devuelve aquel tratamiento
        $tratamiento = $colmena->tratamientos()->createOrFirst(['envio_id' => $request->validated('envio_id')], $request->validated());

        // refresh() relee la fila para incluir el valor por defecto de motivo. 201 si es nuevo, 200 si ya estaba
        return TratamientoResource::make($tratamiento->refresh())->response();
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

        return TratamientoResource::collection($tratamientos)->response()->setStatusCode(201);
    }

    /**
     * Finaliza un tratamiento en curso poniéndole fecha de fin (RF-22).
     */
    public function finalizar(FinalizarTratamientoRequest $request, Tratamiento $tratamiento): TratamientoResource
    {
        // Un fin previsto futuro sigue "en curso" y se puede adelantar; uno de hoy o pasado ya terminó
        abort_if($tratamiento->fecha_fin && ! $tratamiento->fecha_fin->isFuture(), 422, 'Este tratamiento ya está finalizado.');

        $tratamiento->update($request->validated());

        return TratamientoResource::make($tratamiento);
    }

    /**
     * Corrige un tratamiento (un error al teclear la fecha, la dosis...).
     */
    public function update(UpdateTratamientoRequest $request, Tratamiento $tratamiento): TratamientoResource
    {
        $tratamiento->update($request->validated());

        return TratamientoResource::make($tratamiento);
    }

    /**
     * Borra un tratamiento. Sin contraseña, como la colmena: es un dato pequeño. Si es de otro, 404.
     */
    public function destroy(Tratamiento $tratamiento): Response
    {
        Gate::authorize('update', $tratamiento->colmena);

        $tratamiento->delete();

        return response()->noContent();
    }
}
