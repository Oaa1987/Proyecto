<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LimitePeticionesTest extends TestCase
{
    use RefreshDatabase;

    public function test_gastar_el_limite_de_maia_no_bloquea_cambiar_la_contrasena(): void
    {
        // Sin clave de IA, MaIA responde en modo prueba: no sale nada a internet
        config(['services.openrouter.key' => null]);
        $user = User::factory()->create();

        // 7 preguntas: más que el límite de la cuenta (6) pero dentro del de MaIA (10)
        for ($i = 0; $i < 7; $i++) {
            $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertOk();
        }

        // Cada límite tiene su contador: la contraseña falla por validación, no por "demasiados intentos"
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/password', [])
            ->assertUnprocessable();
    }

    public function test_preguntas_y_tareas_comparten_el_limite_de_maia(): void
    {
        config(['services.openrouter.key' => null]);
        $user = User::factory()->create();

        for ($i = 0; $i < 10; $i++) {
            $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertOk();
        }

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertTooManyRequests();
    }
}
