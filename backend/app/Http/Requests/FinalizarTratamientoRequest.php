<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class FinalizarTratamientoRequest extends FormRequest
{
    /**
     * Solo se finalizan tratamientos de colmenas propias; si es de otro, 404 (ColmenaPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('tratamiento')->colmena);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // El inicio no viene en la petición: se compara con el guardado
            'fecha_fin' => [
                'required', 'date', 'before_or_equal:today',
                'after_or_equal:'.$this->route('tratamiento')->fecha_inicio->toDateString(),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha_fin.before_or_equal' => 'La fecha de fin no puede ser posterior a hoy.',
            'fecha_fin.after_or_equal' => 'La fecha de fin no puede ser anterior a la de inicio.',
        ];
    }
}
