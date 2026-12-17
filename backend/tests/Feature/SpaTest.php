<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class SpaTest extends TestCase
{
    private string $indice;

    private bool $creadoEnElTest = false;

    protected function setUp(): void
    {
        parent::setUp();

        // En los tests no se ha compilado React: si no hay spa.html, ponemos uno mínimo
        $this->indice = resource_path('spa.html');
        if (! File::exists($this->indice)) {
            File::put($this->indice, '<div id="root"></div>');
            $this->creadoEnElTest = true;
        }
    }

    protected function tearDown(): void
    {
        // Solo se borra si lo creó el test: nunca el build de verdad
        if ($this->creadoEnElTest) {
            File::delete($this->indice);
        }

        parent::tearDown();
    }

    public function test_las_paginas_de_la_app_devuelven_react(): void
    {
        // /apiarios empieza por "api" pero es de la app: no puede confundirse con la API
        foreach (['/', '/perfil', '/apiarios', '/apiarios/3/tratamientos'] as $ruta) {
            $respuesta = $this->get($ruta)->assertOk();
            $this->assertSame(File::get($this->indice), $respuesta->getContent());
            $this->assertStringStartsWith('text/html', $respuesta->headers->get('Content-Type'));
        }
    }

    public function test_el_navegador_pregunta_siempre_si_hay_una_version_nueva_de_la_pagina(): void
    {
        // En Laravel Cloud todos los archivos llevan fecha de 1980: con Last-Modified, el servidor
        // respondería 304 ("no ha cambiado") después de cada despliegue
        $respuesta = $this->get('/', ['If-Modified-Since' => 'Tue, 01 Jan 1980 00:00:01 GMT'])
            ->assertOk()
            ->assertHeaderMissing('Last-Modified');

        $this->assertStringContainsString('no-cache', $respuesta->headers->get('Cache-Control'));
    }

    public function test_un_archivo_de_assets_que_no_existe_da_404_y_no_la_pagina(): void
    {
        $this->get('/assets/Asistente_IA-viejo.js')->assertNotFound();
    }

    public function test_la_pagina_de_inicio_lleva_las_cabeceras_de_seguridad(): void
    {
        $this->get('/')->assertOk()->assertHeader('Content-Security-Policy')->assertHeader('Referrer-Policy');
    }

    public function test_no_hay_index_html_en_public_que_se_salte_laravel(): void
    {
        // Si existiera, el servidor web lo entregaría en / sin las cabeceras de seguridad
        $this->assertFileDoesNotExist(public_path('index.html'));
    }

    public function test_una_ruta_de_la_api_que_no_existe_sigue_dando_404_en_json(): void
    {
        $this->getJson('/api/no-existe')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json');
    }
}
