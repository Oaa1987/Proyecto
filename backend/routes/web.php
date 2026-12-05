<?php

use Illuminate\Support\Facades\Route;

/*
 * La web es la app React compilada (npm run build), copiada a public/ en el despliegue.
 * Cualquier dirección que no sea de la API devuelve su index.html y React Router pinta la página:
 * así funcionan las recargas (F5) y los enlaces directos como /perfil o /apiarios/3.
 * El index.html se guarda como resources/spa.html y NO en public/: lo que hay en public/ lo entrega
 * el servidor web sin pasar por Laravel, y la página saldría sin las cabeceras de SecurityHeaders (CSP, HSTS...).
 */
// El tipo se indica a mano: Laravel lo adivina por el contenido y podría servirlo como texto plano
Route::get('/{ruta?}', fn () => response()->file(resource_path('spa.html'), ['Content-Type' => 'text/html; charset=UTF-8']))
    // Todo menos "api" y "api/...": /apiarios sí es de la app. Sin ^ ni $, que ya los pone Laravel
    ->where('ruta', '(?!api(?:/|$)).*');
