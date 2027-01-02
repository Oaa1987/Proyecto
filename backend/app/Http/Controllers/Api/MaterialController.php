<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EnvasarRequest;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Requests\UpdateAvisosBaseRequest;
use App\Http\Requests\UpdateMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Http\Resources\MovimientoMaterialResource;
use App\Models\Material;
use App\Models\MovimientoMaterial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Inventario de la Base: material del colmenar, de envasado y productos para vender.
 */
class MaterialController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return MaterialResource::collection($request->user()->materiales()->orderBy('nombre')->orderBy('medida')->get());
    }

    public function store(StoreMaterialRequest $request): JsonResponse
    {
        // La relación pone el user_id: así nadie puede crear material a nombre de otro
        $material = $request->user()->materiales()->create($request->validated());
        $material->movimientos()->create(['cambio' => $material->cantidad, 'cantidad_final' => $material->cantidad, 'motivo' => 'alta']);

        return MaterialResource::make($material)->response()->setStatusCode(201);
    }

    public function update(UpdateMaterialRequest $request, Material $material): MaterialResource
    {
        // Releer con bloqueo: si un envasado llega a la vez, espera y el historial no se descuadra
        $material = DB::transaction(function () use ($request, $material): Material {
            $material = Material::query()->lockForUpdate()->findOrFail($material->getKey());
            $antes = $material->cantidad;
            $material->update($request->safe()->except('origen'));

            if ($material->wasChanged('cantidad')) {
                $material->movimientos()->create([
                    'cambio' => $material->cantidad - $antes,
                    'cantidad_final' => $material->cantidad,
                    'motivo' => $request->validated('origen') === 'ajuste' ? 'ajuste' : 'edicion',
                ]);
            }

            return $material;
        });

        return MaterialResource::make($material);
    }

    /**
     * Resta los botes llenados de cada material marcado y devuelve el inventario entero.
     */
    public function envasar(EnvasarRequest $request): AnonymousResourceCollection
    {
        $datos = $request->validated();

        // El WHERE vuelve a comprobar la cantidad en el mismo UPDATE: si otra petición gastó
        // material entre la validación y aquí, esa fila no cambia y se deshace todo
        DB::transaction(function () use ($request, $datos): void {
            $cambiados = $request->user()->materiales()
                ->whereIn('id', $datos['materiales'])
                ->where('cantidad', '>=', $datos['botes'])
                ->decrement('cantidad', $datos['botes']);

            if ($cambiados !== count($datos['materiales'])) {
                throw ValidationException::withMessages([
                    'botes' => 'Otro cambio acaba de gastar ese material. Vuelve a intentarlo.',
                ]);
            }

            // Un solo INSERT para todos; las filas siguen bloqueadas por el UPDATE hasta el final de la transacción
            MovimientoMaterial::insert($request->user()->materiales()->whereIn('id', $datos['materiales'])->get(['id', 'cantidad'])
                ->map(fn (Material $material): array => [
                    'material_id' => $material->id,
                    'cambio' => -$datos['botes'],
                    'cantidad_final' => $material->cantidad,
                    'motivo' => 'envasado',
                    'created_at' => now(),
                ])->all());
        });

        return $this->index($request);
    }

    /**
     * Los 50 últimos movimientos del material, del más reciente al más antiguo.
     */
    public function movimientos(Material $material): AnonymousResourceCollection
    {
        Gate::authorize('view', $material);

        return MovimientoMaterialResource::collection($material->movimientos()->latest('id')->limit(50)->get());
    }

    /**
     * Enciende o apaga el correo de los lunes con el material que se acaba (comando base:avisos).
     */
    public function avisos(UpdateAvisosBaseRequest $request): JsonResponse
    {
        // Asignado a mano y no por $fillable: así ningún otro formulario de la cuenta puede cambiarlo
        $user = $request->user();
        $user->avisos_base = $request->validated('activos');
        $user->save();

        return response()->json(['avisos_base' => $user->avisos_base]);
    }

    public function destroy(Material $material): Response
    {
        Gate::authorize('delete', $material);

        $material->delete();

        return response()->noContent();
    }
}
