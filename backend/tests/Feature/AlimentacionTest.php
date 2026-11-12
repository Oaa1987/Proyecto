<?php

namespace Tests\Feature;

use App\Models\Alimentacion;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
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

    public function test_solo_el_dueno_puede_modificar_su_colmena(): void
    {
        $colmena = Colmena::factory()->create();
        $dueno = $colmena->apiario->user;
        $otro = User::factory()->create();

        $this->assertSame(404, Gate::forUser($otro)->inspect('update', $colmena)->status());
        $this->assertTrue(Gate::forUser($dueno)->inspect('update', $colmena)->allowed());
        $this->assertFalse(Gate::forUser($otro)->inspect('update', $colmena)->allowed());
    }

    public function test_el_dueno_registra_una_alimentacion(): void
    {
        $colmena = Colmena::factory()->create();

        $respuesta = $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/alimentaciones", [
                'fecha' => today()->toDateString(),
                'tipo' => 'candy',
                'cantidad' => 2.5,
            ]);

        $respuesta->assertCreated()
            ->assertJsonPath('unidad', 'kg')
            ->assertJsonPath('cantidad', '2.50');

        $this->assertDatabaseHas('alimentaciones', ['colmena_id' => $colmena->id, 'tipo' => 'candy']);
    }

    public function test_un_usuario_ajeno_recibe_404_aunque_los_datos_sean_invalidos(): void
    {
        $colmena = Colmena::factory()->create();
        $otro = User::factory()->create();

        $respuesta = $this->actingAs($otro, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/alimentaciones", []);

        $respuesta->assertNotFound();
    }

    public function test_rechaza_datos_invalidos(): void
    {
        $colmena = Colmena::factory()->create();
        $respuesta = $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/alimentaciones", [
                'fecha' => today()->addDay(1)->toDateString(),
                'tipo' => 'jarabe_9_9',
                'cantidad' => 0,
            ]);
        $respuesta->assertUnprocessable()->assertJsonValidationErrors(['fecha', 'tipo', 'cantidad']);
    }

    public function test_sin_sesion_no_se_puede_registrar(): void
    {
        $colmena = Colmena::factory()->create();
        $respuesta = $this->postJson("/api/colmenas/{$colmena->id}/alimentaciones", [
            'fecha' => today()->toDateString(),
            'tipo' => 'candy',
            'cantidad' => 2.5,
        ]);
        $respuesta->assertUnauthorized();

    }

    public function test_la_fecha_de_hoy_vale_de_madrugada_en_espana(): void
    {
        // A las 00:30 del día 8 en España, en UTC todavía es el día 7
        $this->travelTo(Carbon::parse('2026-11-08 00:30:00', 'Europe/Madrid'));
        $colmena = Colmena::factory()->create();

        $respuesta = $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/alimentaciones", [
                'fecha' => '2026-11-08',
                'tipo' => 'candy',
                'cantidad' => 1,
            ]);

        $respuesta->assertCreated();
    }

    public function test_una_colmena_vendida_no_se_puede_alimentar(): void
    {
        $colmena = Colmena::factory()->create(['estado' => 'vendida']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/alimentaciones", ['fecha' => '2026-11-01', 'tipo' => 'candy', 'cantidad' => 1])
            ->assertForbidden();

        $this->assertDatabaseCount('alimentaciones', 0);
    }
}
