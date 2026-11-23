<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateTareaRequest extends FormRequest
{
    /**
     * Solo se marcan tareas propias; si es de otro, 404 (TareaPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('tarea'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Solo se puede cambiar si está hecha: el texto lo escribió MaIA y no se edita
            'hecha' => ['required', 'boolean'],
        ];
    }
}
