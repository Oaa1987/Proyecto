<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreAlimentacionRequest extends FormRequest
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
            'fecha' => ['required', 'date', 'before_or_equal:today'],
            'tipo' => ['required', Rule::in(['jarabe_1_1', 'jarabe_2_1', 'candy', 'polen', 'otro'])],
            'cantidad' => ['required', 'numeric', 'gt:0', 'max:9999.99'],
            'unidad' => ['sometimes', Rule::in(['kg', 'l'])],
            'observaciones' => ['nullable', 'string', 'max:2000'],
            // Solo al crear en una colmena: al corregir o en varias a la vez se descarta
            'envio_id' => [Rule::excludeIf(! $this->route('colmena')), 'nullable', 'uuid'],
        ];
    }

    public function messages(): array
    {
        return [
            'fecha.before_or_equal' => 'La fecha de la alimentación no puede ser posterior a hoy.',
        ];
    }
}
