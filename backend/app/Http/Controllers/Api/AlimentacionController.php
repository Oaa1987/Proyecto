<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAlimentacionRequest;
use App\Models\Colmena;
use Illuminate\Http\JsonResponse;

class AlimentacionController extends Controller
{
    public function store(StoreAlimentacionRequest $request, Colmena $colmena): JsonResponse
    {
        $alimentacion = $colmena->alimentaciones()->create($request->validated());

        return response()->json($alimentacion->refresh(), 201);
    }
}
