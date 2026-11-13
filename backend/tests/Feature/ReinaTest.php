<?php

namespace Tests\Feature;

use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReinaTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_primera_reina_queda_activa(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/reinas", ['anio_nacimiento' => 2026, 'origen' => 'propia'])
            ->assertCreated()
            ->assertJsonPath('activa', true);
    }

    public function test_una_reina_nueva_retira_la_anterior(): void
    {
        $colmena = Colmena::factory()->create();
        $anterior = $colmena->reinas()->create(['anio_nacimiento' => 2024]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/reinas", ['anio_nacimiento' => 2026, 'marcada' => true, 'color_marca' => 'blanco'])
            ->assertCreated();

        // La anterior pasa al historial con la fecha de hoy, y solo queda una activa
        $this->assertDatabaseHas('reinas', ['id' => $anterior->id, 'activa' => false, 'fecha_retirada' => today()->toDateString()]);
        $this->assertSame(1, $colmena->reinas()->where('activa', true)->count());
    }

    public function test_si_esta_marcada_el_color_es_obligatorio(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/reinas", ['marcada' => true])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['color_marca']);
    }

    public function test_una_colmena_muerta_no_recibe_reina(): void
    {
        $colmena = Colmena::factory()->create(['estado' => 'muerta']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/reinas", ['anio_nacimiento' => 2026])
            ->assertForbidden();
    }

    public function test_un_usuario_ajeno_no_puede_cambiar_la_reina(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/reinas", ['anio_nacimiento' => 2026])
            ->assertNotFound();

        $this->assertDatabaseCount('reinas', 0);
    }

    public function test_la_ficha_de_la_colmena_trae_su_historial_y_sus_reinas(): void
    {
        $colmena = Colmena::factory()->create();
        $colmena->reinas()->create(['anio_nacimiento' => 2025]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->getJson("/api/colmenas/{$colmena->id}")
            ->assertOk()
            // Todo lo que la ficha necesita para pintarse
            ->assertJsonStructure(['apiario', 'revisiones', 'tratamientos', 'alimentaciones', 'reinas'])
            ->assertJsonPath('reinas.0.anio_nacimiento', 2025);
    }
}
