<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    /**
     * Registrarse es público: cualquiera puede crear una cuenta.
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
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users'],
            // uncompromised: rechaza contraseñas que han salido en filtraciones (Have I Been Pwned).
            // Solo se envían los 5 primeros caracteres de su hash SHA-1: la contraseña nunca sale del servidor
            'password' => ['required', 'string', Password::min(8)->uncompromised(), 'confirmed'],
            // RF-01: hay que aceptar la política de privacidad, aunque no se guarde en la tabla
            'acepta_privacidad' => ['accepted'],
            // Honeypot: la web lo envía oculto y vacío; si llega relleno, lo ha escrito un bot
            'sitio_web' => ['prohibited'],
        ];
    }

    /**
     * Al bot no se le dice por qué falla, para que no aprenda a saltarse la trampa.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'sitio_web.prohibited' => 'No se ha podido completar el registro.',
        ];
    }
}
