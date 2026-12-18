<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TratamientoTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @var array{producto: string, fecha_inicio: string}
     */
    private array $apivar = ['producto' => 'Apivar', 'fecha_inicio' => '2026-11-01'];

    public function test_el_dueno_registra_un_tratamiento(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertCreated();

        $this->assertDatabaseHas('tratamientos', ['colmena_id' => $colmena->id, 'producto' => 'Apivar']);
    }

    public function test_no_se_abre_otro_con_el_mismo_producto_mientras_hay_uno_en_curso(): void
    {
        $colmena = Colmena::factory()->create();
        $colmena->tratamientos()->create($this->apivar);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['producto']);

        $this->assertDatabaseCount('tratamientos', 1);
    }

    public function test_un_fin_previsto_futuro_sigue_en_curso(): void
    {
        $colmena = Colmena::factory()->create();
        $colmena->tratamientos()->create([...$this->apivar, 'fecha_fin' => now()->addWeek()->toDateString()]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertUnprocessable();
    }

    public function test_finalizado_el_anterior_se_puede_abrir_otro(): void
    {
        $colmena = Colmena::factory()->create();
        $colmena->tratamientos()->create([...$this->apivar, 'fecha_fin' => '2026-11-05']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertCreated();
    }

    public function test_otra_colmena_puede_llevar_el_mismo_producto_a_la_vez(): void
    {
        $colmena = Colmena::factory()->create();
        $otra = Colmena::factory()->for($colmena->apiario)->create();
        // Con fin futuro: si el OR de la regla no fuera entre paréntesis, este bloquearía a la primera
        $otra->tratamientos()->create([...$this->apivar, 'fecha_fin' => now()->addWeek()->toDateString()]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertCreated();
    }

    public function test_un_usuario_ajeno_no_puede_tratar_la_colmena(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertNotFound();

        $this->assertDatabaseCount('tratamientos', 0);
    }

    public function test_el_dueno_trata_varias_colmenas_del_apiario_a_la_vez(): void
    {
        $apiario = Apiario::factory()->create();
        $colmenas = Colmena::factory()->count(3)->for($apiario)->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/tratamientos", [...$this->apivar, 'colmenas' => $colmenas->pluck('id')->all()])
            ->assertCreated()
            ->assertJsonCount(3);

        $this->assertDatabaseCount('tratamientos', 3);
    }

    public function test_no_se_puede_colar_una_colmena_de_otro_apiario(): void
    {
        $mia = Colmena::factory()->create();
        $ajena = Colmena::factory()->create();

        $this->actingAs($mia->apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$mia->apiario_id}/tratamientos", [...$this->apivar, 'colmenas' => [$mia->id, $ajena->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['colmenas.1']);

        $this->assertDatabaseCount('tratamientos', 0);
    }

    public function test_si_una_colmena_ya_lo_tiene_en_curso_no_se_guarda_ninguno(): void
    {
        $libre = Colmena::factory()->create(['codigo' => 'C-01']);
        $ocupada = Colmena::factory()->for($libre->apiario)->create(['codigo' => 'C-07']);
        $ocupada->tratamientos()->create($this->apivar);

        $this->actingAs($libre->apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$libre->apiario_id}/tratamientos", [...$this->apivar, 'colmenas' => [$libre->id, $ocupada->id]])
            ->assertUnprocessable()
            ->assertJsonPath('errors.colmenas.0', fn (string $mensaje) => str_contains($mensaje, 'C-07'));

        // Solo sigue el que ya había: la colmena libre tampoco se ha tratado
        $this->assertDatabaseCount('tratamientos', 1);
    }

    public function test_un_usuario_ajeno_no_puede_tratar_colmenas_de_otro_apiario(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/apiarios/{$colmena->apiario_id}/tratamientos", [...$this->apivar, 'colmenas' => [$colmena->id]])
            ->assertNotFound();

        $this->assertDatabaseCount('tratamientos', 0);
    }

    public function test_una_colmena_muerta_no_se_puede_tratar(): void
    {
        $colmena = Colmena::factory()->create(['estado' => 'muerta']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", $this->apivar)
            ->assertForbidden();

        $this->assertDatabaseCount('tratamientos', 0);
    }

    public function test_una_colmena_vendida_no_entra_en_el_tratamiento_de_varias(): void
    {
        $viva = Colmena::factory()->create();
        $vendida = Colmena::factory()->for($viva->apiario)->create(['estado' => 'vendida']);

        $this->actingAs($viva->apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$viva->apiario_id}/tratamientos", [...$this->apivar, 'colmenas' => [$viva->id, $vendida->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['colmenas.1']);

        $this->assertDatabaseCount('tratamientos', 0);
    }

    public function test_el_registro_del_apiario_incluye_los_tratamientos_que_se_solapan_con_el_periodo(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'C-01']);
        // Empezó antes del periodo pero acabó dentro: tiene que salir
        $colmena->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => '2026-10-25', 'fecha_fin' => '2026-11-10']);
        // Acabó antes del periodo: no sale
        $colmena->tratamientos()->create(['producto' => 'Oxálico', 'fecha_inicio' => '2026-09-01', 'fecha_fin' => '2026-09-15']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->getJson("/api/apiarios/{$colmena->apiario_id}/tratamientos?desde=2026-11-01&hasta=2026-11-30")
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.producto', 'Apivar')
            ->assertJsonPath('0.colmena.codigo', 'C-01');
    }

    public function test_un_usuario_ajeno_no_ve_el_registro_de_tratamientos(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson("/api/apiarios/{$colmena->apiario_id}/tratamientos")
            ->assertNotFound();
    }

    public function test_el_dueno_finaliza_un_tratamiento_en_curso(): void
    {
        $colmena = Colmena::factory()->create();
        $tratamiento = $colmena->tratamientos()->create($this->apivar);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->patchJson("/api/tratamientos/{$tratamiento->id}/finalizar", ['fecha_fin' => today()->toDateString()])
            ->assertOk()
            ->assertJsonPath('fecha_fin', today()->toDateString());
    }

    public function test_no_se_finaliza_el_tratamiento_de_otro(): void
    {
        $tratamiento = Colmena::factory()->create()->tratamientos()->create($this->apivar);

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->patchJson("/api/tratamientos/{$tratamiento->id}/finalizar", ['fecha_fin' => today()->toDateString()])
            ->assertNotFound();

        $this->assertNull($tratamiento->fresh()->fecha_fin);
    }

    public function test_un_tratamiento_finalizado_no_se_vuelve_a_finalizar(): void
    {
        $colmena = Colmena::factory()->create();
        $tratamiento = $colmena->tratamientos()->create([...$this->apivar, 'fecha_fin' => '2026-11-05']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->patchJson("/api/tratamientos/{$tratamiento->id}/finalizar", ['fecha_fin' => today()->toDateString()])
            ->assertUnprocessable();
    }
}
