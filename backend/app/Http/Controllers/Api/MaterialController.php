<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EnvasarRequest;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Requests\UpdateAvisosBaseRequest;
use App\Http\Requests\UpdateMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Models\Material;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * Inventario de la Base: material del colmenar y de envasado.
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

        return MaterialResource::make($material)->response()->setStatusCode(201);
    }

    public function update(UpdateMaterialRequest $request, Material $material): MaterialResource
    {
        $material->update($request->validated());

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
        });

        return $this->index($request);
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
