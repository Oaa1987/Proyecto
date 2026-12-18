<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRevisionRequest;
use App\Http\Requests\UpdateRevisionRequest;
use App\Http\Resources\RevisionResource;
use App\Models\Colmena;
use App\Models\Revision;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class RevisionController extends Controller
{
    /**
     * Registra una revisión (inspección) de una colmena (FU-08).
     */
    public function store(StoreRevisionRequest $request, Colmena $colmena): JsonResponse
    {
        // La relación pone el colmena_id. Si este envío ya se guardó, createOrFirst devuelve aquella revisión
        $revision = $colmena->revisiones()->createOrFirst(['envio_id' => $request->validated('envio_id')], $request->validated());

        // refresh() relee la fila para incluir los valores por defecto (reina_vista, estado_general...).
        // El Resource responde 201 si la revisión se acaba de crear y 200 si ya estaba
        return RevisionResource::make($revision->refresh())->response();
    }

    /**
     * Últimas revisiones dictadas por voz en MaIA, solo de las colmenas del usuario.
     * with() carga colmena y apiario de golpe (sin una consulta por revisión: N+1).
     */
    public function dictadas(Request $request): AnonymousResourceCollection
    {
        $revisiones = Revision::query()
            ->where('dictada', true)
            ->whereIn('colmena_id', $request->user()->colmenas()->select('colmenas.id'))
            ->with(['colmena:id,apiario_id,codigo', 'colmena.apiario:id,nombre'])
            ->latest()
            ->limit(20)
            ->get();

        return RevisionResource::collection($revisiones);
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
