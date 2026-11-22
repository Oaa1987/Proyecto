<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /**
     * Política de contenido (CSP): la página solo carga scripts, estilos, fuentes e imágenes de su propio dominio.
     * Si alguien consiguiera inyectar un <script>, el navegador no lo ejecutaría (no hay 'unsafe-inline'),
     * así que no podría leer el token de la sesión. img-src admite data: porque Vite mete los SVG pequeños
     * dentro del CSS; connect-src 'self' basta porque la API está en el mismo dominio.
     */
    private const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
        ."font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; "
        ."frame-ancestors 'none'";

    /**
     * Cabeceras de seguridad en todas las respuestas, de la web y de la API.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->add([
            'Content-Security-Policy' => self::CSP,
            // El navegador no "adivina" el tipo de un archivo: un .txt subido no se ejecuta como script
            'X-Content-Type-Options' => 'nosniff',
            // Nadie puede meter Nectara en un iframe para engañar al usuario con clics (clickjacking)
            'X-Frame-Options' => 'DENY',
            // A otras webs solo se les dice el dominio de procedencia, nunca la ruta (/apiarios/3)
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            // Solo el micrófono, que usa el dictado de MaIA; cámara y ubicación, bloqueadas
            'Permissions-Policy' => 'camera=(), geolocation=(), microphone=(self)',
        ]);

        // HSTS: el navegador recuerda durante un año que esta web va siempre por HTTPS,
        // así ni la primera petición viaja sin cifrar. Solo en producción: en local no hay HTTPS
        if (app()->isProduction()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        return $response;
    }
}
