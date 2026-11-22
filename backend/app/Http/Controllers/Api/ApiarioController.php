<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DestroyApiarioRequest;
use App\Http\Requests\StoreApiarioRequest;
use App\Http\Requests\UpdateApiarioRequest;
use App\Models\Apiario;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ApiarioController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): Collection
    {
        // withCount añade colmenas_count, contado en SQL sin cargar las colmenas (RF-09)
        return $request->user()->apiarios()->withCount('colmenas')->orderBy('nombre')->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreApiarioRequest $request): JsonResponse
    {
        $datos = $request->validated();

        // La relación pone el user_id: así nadie puede crear apiarios a nombre de otro
        $apiario = $request->user()->apiarios()->create($datos);

        return response()->json($apiario, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Apiario $apiario): Apiario
    {
        // La regla está en ApiarioPolicy::view: si es de otro apicultor, 404 como si no existiera
        Gate::authorize('view', $apiario);

        return $apiario->load(['colmenas' => fn ($consulta) => $consulta->orderBy('codigo')]);
    }

    public function update(UpdateApiarioRequest $request, Apiario $apiario): JsonResponse
    {
        $apiario->update($request->validated());

        return response()->json($apiario);
    }

    public function destroy(DestroyApiarioRequest $request, Apiario $apiario): Response
    {
        $apiario->delete();

        return response()->noContent();
    }
}
