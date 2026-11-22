<?php

namespace Tests\Feature;

use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    public function test_las_respuestas_llevan_las_cabeceras_de_seguridad(): void
    {
        $this->getJson('/api/user')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)')
            ->assertHeader('Content-Security-Policy');
    }

    public function test_la_csp_solo_permite_contenido_del_propio_dominio(): void
    {
        $csp = $this->getJson('/api/user')->headers->get('Content-Security-Policy');

        $this->assertStringContainsString("default-src 'self'", $csp);
        $this->assertStringContainsString("script-src 'self'", $csp);
        $this->assertStringContainsString("frame-ancestors 'none'", $csp);
        // Sin 'unsafe-inline' ni 'unsafe-eval': un script inyectado no se ejecutaría
        $this->assertStringNotContainsString('unsafe', $csp);
    }

    public function test_en_produccion_las_respuestas_llevan_la_cabecera_hsts(): void
    {
        // isProduction() mira el entorno de la aplicación: lo cambiamos solo para este test
        $this->app['env'] = 'production';

        $this->getJson('/api/user')
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    public function test_fuera_de_produccion_no_se_envia_hsts(): void
    {
        // En local (http://localhost) HSTS no tiene sentido: no hay HTTPS
        $this->getJson('/api/user')->assertHeaderMissing('Strict-Transport-Security');
    }

    public function test_la_api_no_acepta_peticiones_desde_otros_dominios(): void
    {
        // Una web ajena que intenta llamar a la API desde el navegador. Con un solo origen permitido,
        // Laravel contesta siempre con el de la app: el navegador ve que no es el suyo y bloquea la llamada
        $permitido = $this->call('OPTIONS', '/api/apiarios', server: [
            'HTTP_ORIGIN' => 'https://atacante.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->headers->get('Access-Control-Allow-Origin');

        $this->assertNotContains($permitido, ['*', 'https://atacante.example']);
    }

    public function test_la_api_acepta_peticiones_desde_la_propia_app(): void
    {
        $this->call('OPTIONS', '/api/apiarios', server: [
            'HTTP_ORIGIN' => config('app.url'),
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertHeader('Access-Control-Allow-Origin', config('app.url'));
    }
}
