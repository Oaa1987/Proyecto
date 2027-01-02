<?php

namespace Tests\Feature;

use App\Models\Material;
use App\Models\MovimientoMaterial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MovimientosMaterialTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return list<array{cambio: int, cantidad_final: int, motivo: string}>
     */
    private function historialDe(Material $material): array
    {
        return $material->movimientos()->orderBy('id')->get(['cambio', 'cantidad_final', 'motivo'])->toArray();
    }

    public function test_al_crear_un_material_se_anota_el_alta(): void
    {
        $user = User::factory()->create();

        $id = $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales', ['grupo' => 'envasado', 'nombre' => 'Tapas', 'cantidad' => 30])
            ->assertCreated()
            ->json('id');

        $this->assertSame([['cambio' => 30, 'cantidad_final' => 30, 'motivo' => 'alta']], $this->historialDe(Material::find($id)));
    }

    public function test_los_botones_anotan_ajuste_y_el_formulario_edicion(): void
    {
        $material = Material::factory()->create(['cantidad' => 10]);
        $datos = $material->only(['grupo', 'nombre', 'medida']);

        $this->actingAs($material->user, 'sanctum');
        $this->putJson("/api/materiales/{$material->id}", [...$datos, 'cantidad' => 9, 'origen' => 'ajuste'])->assertOk();
        $this->putJson("/api/materiales/{$material->id}", [...$datos, 'cantidad' => 15])->assertOk();

        $this->assertSame([
            ['cambio' => -1, 'cantidad_final' => 9, 'motivo' => 'ajuste'],
            ['cambio' => 6, 'cantidad_final' => 15, 'motivo' => 'edicion'],
        ], $this->historialDe($material));
    }

    public function test_si_la_cantidad_no_cambia_no_se_anota_nada(): void
    {
        $material = Material::factory()->create(['cantidad' => 10]);

        $this->actingAs($material->user, 'sanctum')
            ->putJson("/api/materiales/{$material->id}", [...$material->only(['grupo', 'nombre', 'medida', 'cantidad']), 'notas' => 'En el altillo'])
            ->assertOk();

        $this->assertSame([], $this->historialDe($material));
    }

    public function test_editar_material_tiene_limite_por_minuto(): void
    {
        $material = Material::factory()->create(['cantidad' => 0]);
        $datos = $material->only(['grupo', 'nombre', 'medida']);
        $this->actingAs($material->user, 'sanctum');

        for ($i = 1; $i <= 60; $i++) {
            $this->putJson("/api/materiales/{$material->id}", [...$datos, 'cantidad' => $i])->assertOk();
        }

        $this->putJson("/api/materiales/{$material->id}", [...$datos, 'cantidad' => 99])->assertTooManyRequests();
        $this->assertSame(60, $material->movimientos()->count());
    }

    public function test_origen_solo_admite_ajuste(): void
    {
        $material = Material::factory()->create();

        $this->actingAs($material->user, 'sanctum')
            ->putJson("/api/materiales/{$material->id}", [...$material->only(['grupo', 'nombre', 'medida', 'cantidad']), 'origen' => 'alta'])
            ->assertJsonValidationErrors('origen');
    }

    public function test_envasar_anota_un_envasado_por_material(): void
    {
        $user = User::factory()->create();
        $botes = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Botes', 'cantidad' => 40]);
        $tapas = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Tapas', 'cantidad' => 30]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales/envasar', ['botes' => 12, 'materiales' => [$botes->id, $tapas->id]])
            ->assertOk();

        $this->assertSame([['cambio' => -12, 'cantidad_final' => 28, 'motivo' => 'envasado']], $this->historialDe($botes));
        $this->assertSame([['cambio' => -12, 'cantidad_final' => 18, 'motivo' => 'envasado']], $this->historialDe($tapas));
    }

    public function test_el_historial_trae_los_50_ultimos_del_mas_reciente_al_mas_antiguo(): void
    {
        $material = Material::factory()->create();
        $movimientos = MovimientoMaterial::factory()->for($material)->count(51)->create();

        $this->actingAs($material->user, 'sanctum')
            ->getJson("/api/materiales/{$material->id}/movimientos")
            ->assertOk()
            ->assertJsonCount(50)
            ->assertJsonPath('0.id', $movimientos->last()->id)
            ->assertJsonPath('49.id', $movimientos[1]->id)
            ->assertJsonStructure([['id', 'cambio', 'cantidad_final', 'motivo', 'fecha']]);
    }

    public function test_el_historial_de_otro_responde_404_y_sin_sesion_401(): void
    {
        $material = Material::factory()->create();

        $this->getJson("/api/materiales/{$material->id}/movimientos")->assertUnauthorized();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson("/api/materiales/{$material->id}/movimientos")
            ->assertNotFound();
    }

    public function test_al_borrar_el_material_se_borra_su_historial(): void
    {
        $movimiento = MovimientoMaterial::factory()->create();

        $this->actingAs($movimiento->material->user, 'sanctum')
            ->deleteJson("/api/materiales/{$movimiento->material_id}")
            ->assertNoContent();

        $this->assertModelMissing($movimiento);
    }
}
