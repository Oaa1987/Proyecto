<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Cuenta gratis: 1 apiario y 20 colmenas como mucho. La premium no tiene tope.
 */
class LimitesCuentaGratisTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_cuenta_gratis_no_crea_un_segundo_apiario(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson('/api/apiarios', ['nombre' => 'Segundo'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre']);

        $this->assertSame(1, $apiario->user->apiarios()->count());
    }

    public function test_la_cuenta_premium_crea_varios_apiarios(): void
    {
        $apiario = Apiario::factory()->for(User::factory()->premium())->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson('/api/apiarios', ['nombre' => 'Segundo'])
            ->assertCreated();
    }

    public function test_la_cuenta_gratis_no_pasa_de_20_colmenas_ni_en_serie(): void
    {
        $apiario = Apiario::factory()->create();
        // Cualquier estado cuenta: también las muertas y vendidas
        Colmena::factory()->count(18)->for($apiario)->create(['estado' => 'vendida']);

        // 18 + 3 = 21: no se crea ninguna
        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'N-01', 'tipo' => 'layens', 'cantidad' => 3])
            ->assertUnprocessable()
            ->assertJsonPath('errors.cantidad.0', 'A la cuenta gratuita solo le caben 2 colmenas más (máximo 20). Para añadir más, pide al administrador que pase tu cuenta a premium.');
        $this->assertSame(18, $apiario->colmenas()->count());

        // 18 + 2 = 20: justo el tope
        $this->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'N-01', 'tipo' => 'layens', 'cantidad' => 2])
            ->assertCreated();

        $this->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'N-03', 'tipo' => 'layens'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['cantidad']);
    }

    public function test_la_cuenta_premium_pasa_de_20_colmenas(): void
    {
        $apiario = Apiario::factory()->for(User::factory()->premium())->create();
        Colmena::factory()->count(20)->for($apiario)->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'N-01', 'tipo' => 'layens'])
            ->assertCreated();
    }

    public function test_el_usuario_trae_cuantos_apiarios_y_colmenas_tiene(): void
    {
        $apiario = Apiario::factory()->create();
        Colmena::factory()->count(3)->for($apiario)->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->getJson('/api/user')
            ->assertJsonPath('apiarios_count', 1)
            ->assertJsonPath('colmenas_count', 3);
    }
}
