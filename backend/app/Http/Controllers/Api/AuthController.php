<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DestroyUserRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\OlvidarPasswordRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\RestablecerPasswordRequest;
use App\Http\Requests\UpdatePasswordRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use App\Notifications\Bienvenida;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

use function Illuminate\Support\defer;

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

        // Después de responder: si el correo falla, la cuenta ya está creada y el fallo queda en el log
        defer(fn () => $user->notify(new Bienvenida));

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
     * Envía por correo el enlace para elegir una contraseña nueva.
     * Responde lo mismo exista o no la cuenta, para no revelar qué emails están registrados.
     */
    public function olvidarPassword(OlvidarPasswordRequest $request): Response
    {
        $credenciales = $request->safe()->only('email');

        // defer: el correo se envía después de responder. Así ni lo que tarda ni un fallo
        // del proveedor delatan que la cuenta existe (el fallo queda en el log)
        defer(fn () => Password::sendResetLink($credenciales));

        return response()->noContent();
    }

    /**
     * Cambia la contraseña con el token del correo y cierra todas las sesiones.
     */
    public function restablecerPassword(RestablecerPasswordRequest $request): Response
    {
        // El broker comprueba el token (caduca a los 60 minutos) y lo borra al usarlo
        $estado = Password::reset($request->validated(), function (User $user, string $password) {
            DB::transaction(function () use ($user, $password) {
                $user->update(['password' => $password]);
                // Todas, porque puede que otra persona hubiera entrado en la cuenta
                $user->tokens()->delete();

                // El enlace le ha llegado a su correo: con eso queda demostrado que es suyo
                if (! $user->hasVerifiedEmail()) {
                    $user->markEmailAsVerified();
                }
            });
        });

        // El mismo error para un token falso, caducado o de un email sin cuenta
        if ($estado !== Password::PasswordReset) {
            throw ValidationException::withMessages([
                'token' => ['El enlace no es válido o ha caducado. Pide uno nuevo.'],
            ]);
        }

        return response()->noContent();
    }

    /**
     * Confirma el email con el enlace firmado del correo. No pide sesión: puede abrirse en otro dispositivo.
     */
    public function verificarEmail(Request $request): Response
    {
        // La firma garantiza que id y hash son los que puso Laravel, y que no han pasado las 24 horas
        $user = $request->hasValidRelativeSignature() ? User::find($request->query('id')) : null;

        // El mismo error para un enlace falso, caducado o de un email que ya se ha cambiado
        if (! $user || ! hash_equals(sha1($user->email), (string) $request->query('hash'))) {
            throw ValidationException::withMessages([
                'enlace' => ['El enlace no es válido o ha caducado. Pide uno nuevo desde la aplicación.'],
            ]);
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        return response()->noContent();
    }

    /**
     * Envía otra vez el correo para confirmar el email. Sin defer: si falla, el usuario tiene que saberlo.
     */
    public function reenviarVerificacion(Request $request): Response
    {
        if (! $request->user()->hasVerifiedEmail()) {
            $request->user()->sendEmailVerificationNotification();
        }

        return response()->noContent();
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
     * Cambia el nombre y el email del usuario (RF-04). Un email nuevo hay que confirmarlo otra vez.
     */
    public function update(UpdateUserRequest $request): JsonResponse
    {
        $user = $request->user();
        // Solo nombre y email: la contraseña llega para validar, no para guardarse
        $user->fill($request->safe()->only(['name', 'email']));
        $emailNuevo = $user->isDirty('email');

        if ($emailNuevo) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($emailNuevo) {
            // Máximo 3 correos por hora: cambiando de email una y otra vez se podrían enviar a desconocidos y
            // agotar los 100 diarios de Resend. El cambio se guarda igual y queda el botón de reenviar
            RateLimiter::attempt("email-nuevo:{$user->id}", 3, fn () => defer(fn () => $user->sendEmailVerificationNotification()), 3600);
        }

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
