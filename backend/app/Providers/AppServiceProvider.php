<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Los API Resources devuelven el objeto tal cual, sin envolverlo en {"data": ...}: el frontend ya lo espera así
        JsonResource::withoutWrapping();

        // El enlace del correo lleva a la página de React. Los datos van detrás de # porque esa parte no se
        // envía al servidor: el token no queda en sus registros. Con config() y no url(), que se fía de la
        // cabecera Host de la petición: falsificándola, el enlace llevaría el token a otra web
        ResetPassword::createUrlUsing(fn (User $user, string $token): string => rtrim(config('app.url'), '/')
            .'/restablecer-contrasena#'.http_build_query(['token' => $token, 'email' => $user->email]));

        // Lo mismo para el correo que se reenvía para confirmar el email
        VerifyEmail::createUrlUsing(fn (User $user): string => $user->enlaceVerificacion());

        // Permiso para la zona de administración: solo las cuentas con rol "admin".
        // Es un Gate y no una Policy porque no protege un modelo concreto, sino toda una zona
        Gate::define('administrar', fn (User $user): bool => $user->rol === 'admin');

        // Al revés: la gestión de apiarios y MaIA es solo para apicultores. Response::deny() lleva el
        // mensaje que recibe el 403, en español, en vez del "This action is unauthorized." de Laravel
        Gate::define('apicultor', fn (User $user): Response => $user->rol === 'apicultor'
            ? Response::allow()
            : Response::deny('La cuenta de administrador es para administrar: no puede gestionar apiarios, colmenas ni usar MaIA.'));

        // Cada llamada a la IA cuesta dinero: sin confirmar el email se podrían crear cuentas con emails inventados
        // para gastarla. No es el middleware 'verified' de Laravel porque su mensaje está fijo en inglés
        Gate::define('usar-maia', fn (User $user): Response => $user->hasVerifiedEmail()
            ? Response::allow()
            : Response::deny('Para usar MaIA, confirma antes tu email con el enlace que te hemos enviado por correo.'));
    }
}
