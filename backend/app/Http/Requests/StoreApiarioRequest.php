<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreApiarioRequest extends FormRequest
{
    /**
     * Cualquier usuario con sesión puede crear apiarios: el controlador los pone a su nombre.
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
            'nombre' => [
                'required', 'string', 'max:100',
                // Único, pero solo entre los apiarios del mismo usuario (RF-08)
                Rule::unique('apiarios')->where('user_id', $this->user()->id),
            ],
            'ubicacion' => ['nullable', 'string', 'max:255'],
            'descripcion' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * La cuenta gratis solo puede tener User::APIARIOS_GRATIS apiarios; la premium, los que quiera.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $user = $this->user();

                if (! $user->esPremium() && $user->apiarios()->count() >= User::APIARIOS_GRATIS) {
                    $validator->errors()->add('nombre', 'La cuenta gratuita permite '.User::APIARIOS_GRATIS.' apiario. Para tener más, pide al administrador que pase tu cuenta a premium.');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nombre.unique' => 'Ya tienes un apiario con ese nombre.',
        ];
    }
}
