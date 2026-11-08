<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateApiarioRequest;
use App\Models\Apiario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class ApiarioController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        // withCount añade colmenas_count, contado en SQL sin cargar las colmenas (RF-09)
        return $request->user()->apiarios()->withCount('colmenas')->orderBy('nombre')->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $datos = $request->validate([
            'nombre' => [
                'required', 'string', 'max:100',
                // Único, pero solo entre los apiarios del mismo usuario (RF-08)
                Rule::unique('apiarios')->where('user_id', $request->user()->id),
            ],
            'ubicacion' => ['nullable', 'string', 'max:255'],
            'latitud' => ['nullable', 'numeric', 'between:-90,90'],
            'longitud' => ['nullable', 'numeric', 'between:-180,180'],
            'descripcion' => ['nullable', 'string', 'max:2000'],
        ], [
            'nombre.unique' => 'Ya tienes un apiario con ese nombre.',
        ]);

        // La relación pone el user_id: así nadie puede crear apiarios a nombre de otro
        $apiario = $request->user()->apiarios()->create($datos);

        return response()->json($apiario, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, Apiario $apiario)
    {
        // Un apicultor no puede ver apiarios de otro: respondemos como si no existiera
        abort_if($apiario->user()->isNot($request->user()), 404);

        return $apiario->load(['colmenas' => fn ($consulta) => $consulta->orderBy('codigo')]);
    }

    public function update(UpdateApiarioRequest $request, Apiario $apiario): JsonResponse
    {
        $apiario->update($request->validated());

        return response()->json($apiario);
    }

    public function destroy(Apiario $apiario): Response
    {
        Gate::authorize('update', $apiario);

        $apiario->delete();

        return response()->noContent();
    }
}
