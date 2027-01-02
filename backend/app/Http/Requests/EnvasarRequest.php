<?php

namespace App\Http\Requests;

use App\Models\Material;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Envasar: de cada material marcado se gasta uno por bote llenado.
 */
class EnvasarRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'botes' => ['required', 'integer', 'min:1', 'max:10000'],
            'materiales' => ['required', 'array', 'min:1', 'max:50'],
            // Cada id, una vez y solo material de envasado PROPIO: impide restar del inventario de otro
            'materiales.*' => [
                'integer', 'distinct',
                Rule::exists('materiales', 'id')->where('user_id', $this->user()->id)->where('grupo', 'envasado'),
            ],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $faltan = Material::whereIn('id', $this->input('materiales'))
                    ->where('cantidad', '<', $this->integer('botes'))
                    ->orderBy('nombre')
                    ->get()
                    ->map(fn (Material $material) => trim("{$material->nombre} {$material->medida}")." (quedan {$material->cantidad})");

                if ($faltan->isNotEmpty()) {
                    $validator->errors()->add('botes', 'No hay bastante: '.$faltan->join(', ').'.');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'materiales.required' => 'Marca al menos un material.',
            'materiales.*.exists' => 'Ese material no está en tu envasado.',
        ];
    }
}
