<?php

namespace Tests\Feature;

use App\Models\Colmena;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DestroyUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_usuario_elimina_su_cuenta_y_todos_sus_datos(): void
    {
        $colmena = Colmena::factory()->create();
        $usuario = $colmena->apiario->user;
        $usuario->createToken('nectara');

        $this->actingAs($usuario, 'sanctum')
            ->deleteJson('/api/user', ['password' => 'password'])
            ->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $usuario->id]);
        $this->assertDatabaseMissing('colmenas', ['id' => $colmena->id]);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_con_la_contrasena_incorrecta_no_se_borra_nada(): void
    {
        $colmena = Colmena::factory()->create();
        $usuario = $colmena->apiario->user;

        $this->actingAs($usuario, 'sanctum')
            ->deleteJson('/api/user', ['password' => 'mala'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->assertDatabaseHas('users', ['id' => $usuario->id]);
        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id]);
    }

    public function test_sin_sesion_no_se_puede_borrar(): void
    {
        $colmena = Colmena::factory()->create();
        $usuario = $colmena->apiario->user;

        $this->deleteJson('/api/user', ['password' => 'password'])
            ->assertUnauthorized();

        $this->assertDatabaseHas('users', ['id' => $usuario->id]);
    }

    public function test_no_borra_los_datos_de_otro_usuario(): void
    {
        $mia = Colmena::factory()->create();
        $ajena = Colmena::factory()->create();

        $this->actingAs($mia->apiario->user, 'sanctum')
            ->deleteJson('/api/user', ['password' => 'password'])
            ->assertNoContent();

        $this->assertDatabaseMissing('colmenas', ['id' => $mia->id]);
        $this->assertDatabaseHas('colmenas', ['id' => $ajena->id]);
        $this->assertDatabaseHas('users', ['id' => $ajena->apiario->user_id]);
    }
}
