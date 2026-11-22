<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'email', 'max:255',
                // Único entre los usuarios, sin contar el propio: así se puede guardar sin cambiar el email
                Rule::unique('users')->ignore($this->user()),
            ],
            // Cambiar el email es cambiar con qué se entra: pedimos la contraseña, por si alguien usa la sesión abierta
            'current_password' => ['required', 'string', 'current_password:sanctum'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.unique' => 'Ese email ya lo usa otra cuenta.',
            'current_password.required' => 'Escribe tu contraseña para confirmar los cambios.',
            'current_password.current_password' => 'La contraseña no es correcta.',
        ];
    }
}
