<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Reina;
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
}
