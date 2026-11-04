<?php

namespace Tests\Feature;

use App\Models\Alimentacion;
use App\Models\Colmena;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AlimentacionTest extends TestCase
{
    use RefreshDatabase;

    public function test_una_alimentacion_se_guarda_en_su_tabla_y_pertenece_a_su_colmena(): void
    {
        $colmena = Colmena::factory()->create();

        $colmena->alimentaciones()->create([
            'fecha' => '2026-11-04',
            'tipo' => 'jarabe_1_1',
            'cantidad' => 2.5,
        ]);

        $this->assertDatabaseHas('alimentaciones', ['colmena_id' => $colmena->id, 'tipo' => 'jarabe_1_1']);

        $alimentacion = Alimentacion::first();
        $this->assertTrue($alimentacion->colmena->is($colmena));
        $this->assertSame('2.50', $alimentacion->cantidad);
        $this->assertSame('2026-11-04', $alimentacion->toArray()['fecha']);
    }
}
