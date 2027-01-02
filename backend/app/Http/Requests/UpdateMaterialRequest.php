<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Las mismas reglas que al crear; solo añade que el material sea suyo.
 */
class UpdateMaterialRequest extends StoreMaterialRequest
{
    /**
     * Solo se corrige material propio; si es de otro, 404 (MaterialPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('material'));
    }
}
