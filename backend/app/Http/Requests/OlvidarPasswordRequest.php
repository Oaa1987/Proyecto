<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class OlvidarPasswordRequest extends FormRequest
{
    /**
     * Es público: quien ha olvidado la contraseña no puede iniciar sesión.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Sin la regla exists:users a propósito: su error diría qué emails tienen cuenta.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
        ];
    }
}
