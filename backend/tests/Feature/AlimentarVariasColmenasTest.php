<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AlimentarVariasColmenasTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @var array{fecha: string, tipo: string, cantidad: float}
     */
    private array $jarabe = ['fecha' => '2026-11-01', 'tipo' => 'jarabe_1_1', 'cantidad' => 1.5];

    public function test_el_dueno_alimenta_varias_colmenas_del_apiario_a_la_vez(): void
    {
        $apiario = Apiario::factory()->create();
        $colmenas = Colmena::factory()->count(3)->for($apiario)->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/alimentaciones", [...$this->jarabe, 'colmenas' => $colmenas->pluck('id')->all()])
            ->assertCreated()
            ->assertJsonCount(3);

        $this->assertDatabaseCount('alimentaciones', 3);
    }

    public function test_no_se_puede_colar_una_colmena_de_otro_apiario(): void
    {
        $mia = Colmena::factory()->create();
        $ajena = Colmena::factory()->create();

        $this->actingAs($mia->apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$mia->apiario_id}/alimentaciones", [...$this->jarabe, 'colmenas' => [$mia->id, $ajena->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['colmenas.1']);

        $this->assertDatabaseCount('alimentaciones', 0);
    }

    public function test_una_colmena_muerta_no_entra_en_la_alimentacion_de_varias(): void
    {
        $viva = Colmena::factory()->create();
        $muerta = Colmena::factory()->for($viva->apiario)->create(['estado' => 'muerta']);

        $this->actingAs($viva->apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$viva->apiario_id}/alimentaciones", [...$this->jarabe, 'colmenas' => [$viva->id, $muerta->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['colmenas.1']);

        $this->assertDatabaseCount('alimentaciones', 0);
    }

    public function test_sin_colmenas_marcadas_no_se_guarda_nada(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/alimentaciones", [...$this->jarabe, 'colmenas' => []])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['colmenas']);
    }

    public function test_un_usuario_ajeno_no_puede_alimentar_colmenas_de_otro_apiario(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/apiarios/{$colmena->apiario_id}/alimentaciones", [...$this->jarabe, 'colmenas' => [$colmena->id]])
            ->assertNotFound();

        $this->assertDatabaseCount('alimentaciones', 0);
    }
}
