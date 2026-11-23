<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class GenerarTareasRequest extends FormRequest
{
    /**
     * Cualquier usuario con sesión puede pedir tareas; MaIA solo recibe sus propios datos.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Opcional: sin texto, MaIA propone lo pendiente de los próximos días. Mismo límite que las consultas
            'peticion' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
