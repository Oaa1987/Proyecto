<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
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
            ]);
    }
}
