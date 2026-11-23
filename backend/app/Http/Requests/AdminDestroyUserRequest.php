<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class AdminDestroyUserRequest extends FormRequest
{
    /**
     * Desde la administración solo se borran apicultores: ni la propia cuenta (eso va en Perfil,
     * y quien llega aquí es admin) ni la de otro administrador. Si no, 403.
     */
    public function authorize(): bool
    {
        return $this->route('user')->rol === 'apicultor';
    }

    /**
     * Borrar una cuenta ajena no se puede deshacer: el admin confirma con su contraseña.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'password' => ['required', 'string', 'current_password:sanctum'],
        ];
    }
}
