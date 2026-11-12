<?php

namespace Tests\Feature;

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
}
