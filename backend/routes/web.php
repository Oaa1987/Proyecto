<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

/*
 * La web es la app React compilada (npm run build), copiada a public/ en el despliegue.
 * Cualquier dirección que no sea de la API devuelve su index.html y React Router pinta la página:
 * así funcionan las recargas (F5) y los enlaces directos como /perfil o /apiarios/3.
 * El index.html se guarda como resources/spa.html y NO en public/: lo que hay en public/ lo entrega
 * el servidor web sin pasar por Laravel, y la página saldría sin las cabeceras de SecurityHeaders (CSP, HSTS...).
 */
// El tipo se indica a mano: Laravel lo adivina por el contenido y podría servirlo como texto plano
// no-cache: el navegador pregunta siempre si hay versión nueva. Con response()->file() no bastaría: añade
// Last-Modified, que en Laravel Cloud es siempre 1980, y tras un despliegue respondería 304 (no ha cambiado)
Route::get('/{ruta?}', fn () => response(File::get(resource_path('spa.html')), 200, [
    'Content-Type' => 'text/html; charset=UTF-8',
    'Cache-Control' => 'no-cache',
]))
    // Todo menos "api" y "assets", solos o con algo detrás: /apiarios sí es de la app. Un JS que ya no
    // existe debe dar 404, no esta página. Sin ^ ni $, que ya los pone Laravel
    ->where('ruta', '(?!(?:api|assets)(?:/|$)).*');
