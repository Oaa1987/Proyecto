<?php

use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Global: todas las respuestas, de la web y de la API, llevan las cabeceras de seguridad (y HSTS en producción)
        $middleware->append(SecurityHeaders::class);

        // Sin sesión, la URL de entrada es la pantalla /login de React (Laravel no tiene una ruta llamada "login")
        $middleware->redirectGuestsTo('/login');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // La API responde siempre en JSON: sin sesión da 401 aunque el navegador no pida JSON
        $exceptions->shouldRenderJsonWhen(fn (Request $request): bool => $request->is('api/*'));
    })->create();
