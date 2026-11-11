<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class UpdateColmenaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('colmena'));
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $colmena = $this->route('colmena');

        return [
            'codigo' => [
                'required', 'string', 'max:30',
                // Único entre las colmenas de su apiario; ignore() la excluye a ella para poder guardar sin cambiar el código
                Rule::unique('colmenas')->where('apiario_id', $colmena->apiario_id)->ignore($colmena),
            ],
            // Los mismos valores que los enum de la migración
            'tipo' => ['required', Rule::in(['layens', 'langstroth', 'dadant', 'perfeccion', 'otro'])],
            'estado' => ['required', Rule::in(['activa', 'huerfana', 'enjambrada', 'muerta', 'vendida'])],
            'fecha_alta' => ['nullable', 'date'],
            'notas' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'codigo.unique' => 'Ya hay una colmena con ese código en este apiario.',
        ];
    }
}
