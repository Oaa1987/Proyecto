<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreReinaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        return Gate::inspect('cuidar', $this->route('colmena'));
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'anio_nacimiento' => ['nullable', 'integer', 'min:2000', 'max:'.now()->year],
            'marcada' => ['boolean'],
            // Si está marcada, el color es obligatorio
            'color_marca' => ['nullable', 'required_if_accepted:marcada', Rule::in(['blanco', 'amarillo', 'rojo', 'verde', 'azul'])],
            'origen' => ['sometimes', Rule::in(['propia', 'comprada', 'enjambre', 'desconocido'])],
        ];
    }

    public function messages(): array
    {
        return [
            'anio_nacimiento.max' => 'El año de nacimiento no puede ser posterior al actual.',
            'color_marca.required_if_accepted' => 'Si la reina está marcada, indica el color de la marca.',
        ];
    }
}
