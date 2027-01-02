<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Query\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMaterialRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $medida = $this->input('medida');

        return [
            // Los mismos valores que el enum de la migración
            'grupo' => ['required', Rule::in(['colmenar', 'envasado', 'producto'])],
            'nombre' => [
                'required', 'string', 'max:100',
                // El mismo nombre y medida, una sola vez por usuario. Sin medida, where() busca medida IS NULL.
                // Al corregir, ignore() excluye el propio material; al crear no hay ninguno en la ruta
                Rule::unique('materiales')
                    ->where(fn (Builder $consulta) => $consulta
                        ->where('user_id', $this->user()->id)
                        ->where('medida', is_string($medida) ? $medida : null))
                    ->ignore($this->route('material')),
            ],
            'medida' => ['nullable', 'string', 'max:50'],
            'cantidad' => ['required', 'integer', 'min:0', 'max:999999'],
            'minimo' => ['nullable', 'integer', 'min:0', 'max:999999'],
            // Lo que cabe en decimal(8,2)
            'precio' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:999999.99'],
            'proveedor' => ['nullable', 'string', 'max:100'],
            'notas' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.unique' => 'Ya tienes ese material con la misma medida. Cambia su cantidad en la lista.',
        ];
    }
}
