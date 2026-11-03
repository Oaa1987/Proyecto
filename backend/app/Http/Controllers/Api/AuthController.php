<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Registra un nuevo usuario y devuelve su token.
     * Exige aceptar la política de privacidad (RF-01), aunque no se guarda en la tabla.
     */
    public function register(Request $request)
    {
        $datos = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'acepta_privacidad' => ['accepted'],
        ]);

        $user = User::create([
            'name' => $datos['name'],
            'email' => $datos['email'],
            'password' => $datos['password'],
        ]);

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('nectara', ['*'], now()->addHours(8))->plainTextToken,
        ], 201);
    }

    /**
     * Comprueba las credenciales y devuelve un token nuevo.
     * Con "Recuérdame en este dispositivo" el token dura 30 días; sin ella, 8 horas.
     */
    public function login(Request $request)
    {
        $datos = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'recordar' => ['boolean'],
        ]);

        $user = User::where('email', $datos['email'])->first();

        if (! $user || ! Hash::check($datos['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email o contraseña incorrectos.'],
            ]);
        }

        $caduca = $request->boolean('recordar') ? now()->addDays(30) : now()->addHours(8);

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('nectara', ['*'], $caduca)->plainTextToken,
        ]);
    }

    /**
     * Revoca el token con el que se ha hecho la petición.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
