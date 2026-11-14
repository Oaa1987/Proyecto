<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PreguntarAsistenteRequest extends FormRequest
{
    /**
     * Cualquier usuario con sesión puede preguntar; MaIA solo recibe sus propios datos.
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
            // Mismo límite que el maxLength del textarea del frontend
            'pregunta' => ['required', 'string', 'max:1000'],
        ];
    }
}
