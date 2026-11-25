<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class DestroyUserRequest extends FormRequest
{
    /**
     * Cualquiera puede borrar su cuenta, salvo el último administrador: Nectara se quedaría sin nadie
     * que la administre. Response::deny() manda el porqué en el 403, en español.
     */
    public function authorize(): Response
    {
        $esUltimoAdmin = $this->user()->rol === 'admin' && User::where('rol', 'admin')->count() === 1;

        return $esUltimoAdmin
            ? Response::deny('Eres el único administrador: nombra a otro antes de eliminar tu cuenta.')
            : Response::allow();
    }

    /**
     * Get the validation rules that apply to the request.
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
