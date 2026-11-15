<?php

use Illuminate\Support\Facades\Route;

/*
 * La web es la app React compilada (npm run build), copiada a public/ en el despliegue.
 * Cualquier dirección que no sea de la API devuelve su index.html y React Router pinta la página:
 * así funcionan las recargas (F5) y los enlaces directos como /perfil o /apiarios/3.
 */
// El tipo se indica a mano: Laravel lo adivina por el contenido y podría servirlo como texto plano
Route::get('/{ruta?}', fn () => response()->file(public_path('index.html'), ['Content-Type' => 'text/html; charset=UTF-8']))
    // Todo menos "api" y "api/...": /apiarios sí es de la app. Sin ^ ni $, que ya los pone Laravel
    ->where('ruta', '(?!api(?:/|$)).*');
