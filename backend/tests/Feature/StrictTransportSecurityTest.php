<?php

namespace Tests\Feature;

use Tests\TestCase;

class StrictTransportSecurityTest extends TestCase
{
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
}
