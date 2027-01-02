<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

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

    /**
     * Además de las reglas de crear, «origen»: los botones +/− mandan «ajuste» para que el
     * historial lo distinga de una corrección con el formulario.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [...parent::rules(), 'origen' => ['nullable', Rule::in(['ajuste'])]];
    }
}
