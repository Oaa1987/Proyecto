<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AsistenteIAService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery\MockInterface;
use RuntimeException;
use Tests\TestCase;

class AsistenteTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_consulta_respondida_se_guarda_para_el_usuario(): void
    {
        // Servicio falso: no llama a OpenRouter (ni gasta créditos ni necesita red)
        $this->mock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->once()->with('¿Cuándo trato la varroa?')->andReturn('En otoño.');
        });
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => '¿Cuándo trato la varroa?'])
            ->assertOk()
            ->assertJsonPath('respuesta', 'En otoño.');

        $this->assertDatabaseHas('consultas_ia', [
            'user_id' => $user->id,
            'pregunta' => '¿Cuándo trato la varroa?',
            'respuesta' => 'En otoño.',
        ]);
    }

    public function test_si_la_ia_falla_no_se_guarda_nada(): void
    {
        $this->mock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andThrow(new RuntimeException('Sin red'));
        });

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertServiceUnavailable();

        $this->assertDatabaseCount('consultas_ia', 0);
    }
}
