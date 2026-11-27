<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DestroyApiarioRequest;
use App\Http\Requests\StoreApiarioRequest;
use App\Http\Requests\UpdateApiarioRequest;
use App\Http\Resources\ApiarioResource;
use App\Models\Apiario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ApiarioController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        // withCount añade colmenas_count, contado en SQL sin cargar las colmenas (RF-09)
        return ApiarioResource::collection($request->user()->apiarios()->withCount('colmenas')->orderBy('nombre')->get());
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreApiarioRequest $request): JsonResponse
    {
        $datos = $request->validated();

        // La relación pone el user_id: así nadie puede crear apiarios a nombre de otro
        $apiario = $request->user()->apiarios()->create($datos);

        return ApiarioResource::make($apiario)->response()->setStatusCode(201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Apiario $apiario): ApiarioResource
    {
        // La regla está en ApiarioPolicy::view: si es de otro apicultor, 404 como si no existiera
        Gate::authorize('view', $apiario);

        return ApiarioResource::make($apiario->load(['colmenas' => fn ($consulta) => $consulta->orderBy('codigo')]));
    }

    public function update(UpdateApiarioRequest $request, Apiario $apiario): ApiarioResource
    {
        $apiario->update($request->validated());

        return ApiarioResource::make($apiario);
    }

    public function destroy(DestroyApiarioRequest $request, Apiario $apiario): Response
    {
        $apiario->delete();

        return response()->noContent();
    }
}
