<?php

namespace App\Http\Requests;

use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreRevisionRequest extends FormRequest
{
    /**
     * Solo se revisan colmenas propias; si es de otro, 404 (lo decide ColmenaPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('colmena'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // No se puede registrar una revisión en el futuro
            'fecha' => ['required', 'date', 'before_or_equal:today'],
            'reina_vista' => ['boolean'],
            'hay_puesta' => ['boolean'],
            // Hay colmenas Layens de hasta 20 cuadros o más; 30 deja margen y frena errores de tecleo
            'cuadros_cria' => ['nullable', 'integer', 'min:0', 'max:30'],
            'cuadros_miel' => ['nullable', 'integer', 'min:0', 'max:30'],
            // Los mismos valores que los enum de la migración
            'nivel_varroa' => ['nullable', Rule::in(['nulo', 'bajo', 'medio', 'alto'])],
            'temperamento' => ['nullable', Rule::in(['tranquila', 'normal', 'agresiva'])],
            'estado_general' => ['sometimes', Rule::in(['bueno', 'regular', 'malo'])],
            'observaciones' => ['nullable', 'string', 'max:2000'],
            // true cuando se guarda desde la pestaña Revisión de MaIA (dictada por voz)
            'dictada' => ['boolean'],
            // Solo al crear en una colmena: al corregir o en varias a la vez se descarta
            'envio_id' => [Rule::excludeIf(! $this->route('colmena')), 'nullable', 'uuid'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fecha.before_or_equal' => 'La fecha de la revisión no puede ser posterior a hoy.',
        ];
    }
}
