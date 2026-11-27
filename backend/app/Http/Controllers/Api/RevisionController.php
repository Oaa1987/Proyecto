<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRevisionRequest;
use App\Http\Requests\UpdateRevisionRequest;
use App\Http\Resources\RevisionResource;
use App\Models\Colmena;
use App\Models\Revision;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class RevisionController extends Controller
{
    /**
     * Registra una revisión (inspección) de una colmena (FU-08).
     */
    public function store(StoreRevisionRequest $request, Colmena $colmena): JsonResponse
    {
        $datos = $request->validated();

        // La relación pone el colmena_id
        $revision = $colmena->revisiones()->create($datos);

        // refresh() relee la fila para incluir los valores por defecto (reina_vista, estado_general...)
        return RevisionResource::make($revision->refresh())->response()->setStatusCode(201);
    }

    /**
     * Corrige una revisión (un error al teclear la fecha, el nivel de varroa...).
     */
    public function update(UpdateRevisionRequest $request, Revision $revision): RevisionResource
    {
        $revision->update($request->validated());

        return RevisionResource::make($revision);
    }

    /**
     * Borra una revisión. Sin contraseña, como la colmena: es un dato pequeño. Si es de otro, 404.
     */
    public function destroy(Revision $revision): Response
    {
        Gate::authorize('update', $revision->colmena);

        $revision->delete();

        return response()->noContent();
    }
}
