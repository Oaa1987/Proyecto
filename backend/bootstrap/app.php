<?php

use App\Http\Middleware\StrictTransportSecurity;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Global: todas las respuestas, de la web y de la API, llevan la cabecera HSTS en producción
        $middleware->append(StrictTransportSecurity::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
