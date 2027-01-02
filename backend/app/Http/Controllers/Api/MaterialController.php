<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EnvasarRequest;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Requests\UpdateMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Models\Material;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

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

        // Un solo UPDATE: se descuentan todos o ninguno
        $request->user()->materiales()->whereIn('id', $datos['materiales'])->decrement('cantidad', $datos['botes']);

        return $this->index($request);
    }

    public function destroy(Material $material): Response
    {
        Gate::authorize('delete', $material);

        $material->delete();

        return response()->noContent();
    }
}
