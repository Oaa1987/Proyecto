<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Corregir una reina ya guardada: las mismas reglas que al crearla (StoreReinaRequest).
 */
class UpdateReinaRequest extends StoreReinaRequest
{
    /**
     * Solo el dueño de la colmena; si es de otro, 404 (ColmenaPolicy). Se usa "update" y no "cuidar":
     * el historial de una colmena muerta o vendida también se puede corregir.
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('reina')->colmena);
    }
}
