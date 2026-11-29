<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Reina;
use App\Models\Tarea;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiResourcesTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_listado_de_apiarios_no_expone_campos_internos(): void
    {
        $user = User::factory()->create();
        Apiario::factory()->for($user)->create();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/apiarios')
            ->assertOk()
            ->assertJsonStructure([['id', 'nombre', 'ubicacion', 'descripcion', 'colmenas_count']])
            ->assertJsonMissingPath('0.user_id')
            ->assertJsonMissingPath('0.updated_at')
            ->assertJsonMissingPath('data');
    }

    public function test_la_ficha_de_colmena_mantiene_fechas_cortas_y_oculta_campos_internos(): void
    {
        $colmena = Colmena::factory()->create(['fecha_alta' => '2026-11-02']);
        Reina::factory()->for($colmena)->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->getJson("/api/colmenas/{$colmena->id}")
            ->assertOk()
            ->assertJsonPath('fecha_alta', '2026-11-02')
            ->assertJsonPath('apiario', ['id' => $colmena->apiario->id, 'nombre' => $colmena->apiario->nombre])
            ->assertJsonPath('reinas.0.created_at', now()->toDateString())
            ->assertJsonMissingPath('apiario_id')
            ->assertJsonMissingPath('updated_at')
            ->assertJsonMissingPath('reinas.0.colmena_id');
    }

    public function test_crear_un_tratamiento_devuelve_201_sin_envoltura_y_el_registro_lo_lista_con_su_colmena(): void
    {
        $colmena = Colmena::factory()->create();
        $user = $colmena->apiario->user;

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/tratamientos", ['producto' => 'Apivar', 'fecha_inicio' => '2026-11-02'])
            ->assertCreated()
            ->assertJsonPath('producto', 'Apivar')
            ->assertJsonPath('fecha_inicio', '2026-11-02')
            ->assertJsonMissingPath('data')
            ->assertJsonMissingPath('colmena_id');

        $this->getJson("/api/apiarios/{$colmena->apiario->id}/tratamientos")
            ->assertOk()
            ->assertJsonPath('0.colmena', ['id' => $colmena->id, 'codigo' => $colmena->codigo])
            ->assertJsonMissingPath('data')
            ->assertJsonMissingPath('0.colmena_id');
    }

    public function test_las_tareas_llevan_colmena_y_apiario_recortados_sin_ids_internos(): void
    {
        $colmena = Colmena::factory()->create();
        $user = $colmena->apiario->user;
        Tarea::factory()->for($user)->create(['colmena_id' => $colmena->id]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/tareas')
            ->assertOk()
            ->assertJsonPath('pendientes.0.colmena', [
                'id' => $colmena->id,
                'codigo' => $colmena->codigo,
                'apiario' => ['id' => $colmena->apiario->id, 'nombre' => $colmena->apiario->nombre],
            ])
            ->assertJsonMissingPath('pendientes.0.user_id')
            ->assertJsonMissingPath('pendientes.0.colmena_id');
    }
}
