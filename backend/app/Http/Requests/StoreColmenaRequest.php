<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreColmenaRequest extends FormRequest
{
    /**
     * Solo se añaden colmenas a apiarios propios; si es de otro, 404 (lo decide ApiarioPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('apiario'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'codigo' => [
                'required', 'string', 'max:30',
                // Único, pero solo entre las colmenas del mismo apiario
                Rule::unique('colmenas')->where('apiario_id', $this->route('apiario')->id),
            ],
            // Los mismos valores que el enum de la migración
            'tipo' => ['required', Rule::in(['layens', 'langstroth', 'dadant', 'perfeccion', 'otro'])],
            'fecha_alta' => ['nullable', 'date'],
            'notas' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'codigo.unique' => 'Ya hay una colmena con ese código en este apiario.',
        ];
    }
}
