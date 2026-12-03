<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class InterpretarRevisionRequest extends FormRequest
{
    /**
     * Cualquier apicultor con sesión; MaIA solo recibe sus propias colmenas.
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
            // Lo dictado por voz. Mismo límite que las consultas
            'dictado' => ['required', 'string', 'max:1000'],
        ];
    }
}
