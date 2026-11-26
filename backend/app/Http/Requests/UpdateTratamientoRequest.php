<?php

namespace App\Http\Requests;

use App\Models\Colmena;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Corregir un tratamiento ya guardado: las mismas reglas que al crearlo (StoreTratamientoRequest).
 */
class UpdateTratamientoRequest extends StoreTratamientoRequest
{
    /**
     * Solo el dueño de la colmena; si es de otro, 404 (ColmenaPolicy). Se usa "update" y no "cuidar":
     * el historial de una colmena muerta o vendida también se puede corregir.
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->colmena());
    }

    protected function colmena(): Colmena
    {
        return $this->route('tratamiento')->colmena;
    }
}
