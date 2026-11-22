<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UpdateUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_usuario_cambia_su_nombre_y_email(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user', ['name' => 'Paco Nuevo', 'email' => 'nuevo@nectara.test', 'current_password' => 'password'])
            ->assertOk()
            ->assertJsonPath('email', 'nuevo@nectara.test')
            ->assertJsonMissingPath('password');

        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'Paco Nuevo', 'email' => 'nuevo@nectara.test']);
    }

    public function test_se_puede_guardar_sin_cambiar_el_email(): void
    {
        $user = User::factory()->create(['email' => 'mismo@nectara.test']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user', ['name' => 'Otro nombre', 'email' => 'mismo@nectara.test', 'current_password' => 'password'])
            ->assertOk();
    }

    public function test_no_puede_usar_el_email_de_otra_cuenta(): void
    {
        User::factory()->create(['email' => 'ocupado@nectara.test']);
        $user = User::factory()->create(['email' => 'libre@nectara.test']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user', ['name' => $user->name, 'email' => 'ocupado@nectara.test', 'current_password' => 'password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => 'libre@nectara.test']);
    }

    public function test_con_la_contrasena_mal_no_cambia_nada(): void
    {
        $user = User::factory()->create(['name' => 'Paco', 'email' => 'paco@nectara.test']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user', ['name' => 'Otro', 'email' => 'otro@nectara.test', 'current_password' => 'no-es-esta'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'Paco', 'email' => 'paco@nectara.test']);
    }

    public function test_sin_contrasena_no_cambia_nada(): void
    {
        $user = User::factory()->create(['email' => 'paco@nectara.test']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user', ['name' => 'Otro', 'email' => 'otro@nectara.test'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => 'paco@nectara.test']);
    }

    public function test_sin_sesion_no_se_puede_modificar(): void
    {
        $this->putJson('/api/user', ['name' => 'X', 'email' => 'x@nectara.test'])
            ->assertUnauthorized();
    }
}
