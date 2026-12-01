<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreAlimentacionesApiarioRequest extends StoreAlimentacionRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('apiario'));
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Las reglas de una alimentación más la lista de colmenas
            ...parent::rules(),
            'colmenas' => ['required', 'array', 'min:1'],
            // Cada id, una vez y solo de ESTE apiario: impide colar colmenas de otro apicultor; muertas y vendidas no se alimentan
            'colmenas.*' => ['integer', 'distinct', Rule::exists('colmenas', 'id')->where('apiario_id', $this->route('apiario')->id)->whereNotIn('estado', ['muerta', 'vendida'])],
        ];
    }
}
