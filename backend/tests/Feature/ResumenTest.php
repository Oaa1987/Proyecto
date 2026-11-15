<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResumenTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_panel_avisa_de_tratamientos_en_curso_y_colmenas_sin_revisar(): void
    {
        $apiario = Apiario::factory()->create();
        $revisada = Colmena::factory()->for($apiario)->create(['codigo' => 'REV-01', 'estado' => 'activa']);
        $olvidada = Colmena::factory()->for($apiario)->create(['codigo' => 'OLV-01', 'estado' => 'activa']);
        Colmena::factory()->for($apiario)->create(['codigo' => 'MUE-01', 'estado' => 'muerta']); // no se visita
        Colmena::factory()->create(['codigo' => 'AJENA-99']); // de otro usuario

        $revisada->revisiones()->create(['fecha' => today()->subDays(5)->toDateString()]);
        $olvidada->revisiones()->create(['fecha' => today()->subDays(40)->toDateString()]);

        $revisada->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => today()->subWeek()->toDateString()]);
        $revisada->tratamientos()->create([
            'producto' => 'Oxálico',
            'fecha_inicio' => today()->subMonths(2)->toDateString(),
            'fecha_fin' => today()->subMonth()->toDateString(), // ya terminado
        ]);

        $this->actingAs($apiario->user, 'sanctum')
            ->getJson('/api/resumen')
            ->assertOk()
            ->assertJsonPath('tratamientos_en_curso', 1)
            ->assertJsonCount(1, 'sin_revisar')
            ->assertJsonPath('sin_revisar.0.codigo', 'OLV-01')
            ->assertJsonPath('sin_revisar.0.apiario.nombre', $apiario->nombre);
    }
}
