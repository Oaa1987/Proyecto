<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Material;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResumenTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_panel_cuenta_solo_mis_datos_y_los_tratamientos_en_curso(): void
    {
        $apiario = Apiario::factory()->create();
        $activa = Colmena::factory()->for($apiario)->create(['estado' => 'activa']);
        Colmena::factory()->for($apiario)->create(['estado' => 'muerta']);
        Colmena::factory()->create(); // de otro usuario

        $activa->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => today()->subWeek()->toDateString()]);
        $activa->tratamientos()->create([
            'producto' => 'Oxálico',
            'fecha_inicio' => today()->subMonths(2)->toDateString(),
            'fecha_fin' => today()->subMonth()->toDateString(), // ya terminado
        ]);

        $this->actingAs($apiario->user, 'sanctum')
            ->getJson('/api/resumen')
            ->assertOk()
            ->assertExactJson([
                'apiarios' => 1,
                'colmenas' => 2,
                'activas' => 1,
                'tratamientos_en_curso' => 1,
                'materiales_bajos' => [],
            ]);
    }

    public function test_el_panel_avisa_solo_de_mis_materiales_en_su_minimo_o_por_debajo(): void
    {
        $user = User::factory()->create();
        Material::factory()->for($user)->create(['nombre' => 'Tapas', 'cantidad' => 2, 'minimo' => 10]);
        Material::factory()->for($user)->create(['nombre' => 'Cuadros', 'cantidad' => 5, 'minimo' => 5]);
        Material::factory()->for($user)->create(['nombre' => 'Botes', 'cantidad' => 50, 'minimo' => 10]); // por encima
        Material::factory()->for($user)->create(['nombre' => 'Alzas', 'cantidad' => 0, 'minimo' => null]); // sin aviso
        Material::factory()->create(['cantidad' => 0, 'minimo' => 5]); // de otro usuario

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/resumen')
            ->assertOk()
            ->assertJsonCount(2, 'materiales_bajos')
            ->assertJsonPath('materiales_bajos.0.nombre', 'Cuadros')
            ->assertJsonPath('materiales_bajos.1.nombre', 'Tapas');
    }
}
