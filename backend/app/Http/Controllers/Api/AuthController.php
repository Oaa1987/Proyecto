<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DestroyUserRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdatePasswordRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Registra un nuevo usuario y devuelve su token.
     * Exige aceptar la política de privacidad (RF-01), aunque no se guarda en la tabla.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $datos = $request->validated();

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
    public function login(LoginRequest $request): JsonResponse
    {
        $datos = $request->validated();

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
    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    /**
     * Cambia el nombre y el email del usuario (RF-04).
     */
    public function update(UpdateUserRequest $request): JsonResponse
    {
        $user = $request->user();
        // Solo nombre y email: la contraseña llega para validar, no para guardarse
        $user->update($request->safe()->only(['name', 'email']));

        return response()->json($user);
    }

    /**
     * Cambia la contraseña y cierra la sesión en los demás dispositivos (RF-05).
     */
    public function updatePassword(UpdatePasswordRequest $request): Response
    {
        $user = $request->user();
        // El cast 'hashed' del modelo User la cifra antes de guardarla
        $user->update(['password' => $request->validated('password')]);

        // Borra los tokens de los otros dispositivos y conserva el de esta sesión
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id ?? 0)->delete();

        return response()->noContent();
    }

    /**
     * Elimina la cuenta del usuario y, en cascada, sus apiarios y todo su historial (RF-07).
     */
    public function destroy(DestroyUserRequest $request): Response
    {
        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            $user->delete();
        });

        return response()->noContent();
    }
}
