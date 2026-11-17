<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_visitante_se_registra_y_recibe_su_token(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
            'acepta_privacidad' => true,
        ])
            ->assertCreated()
            ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

        $this->assertDatabaseHas('users', ['email' => 'ana@example.com']);
    }

    public function test_no_se_registra_sin_aceptar_la_privacidad(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('acepta_privacidad');

        $this->assertDatabaseCount('users', 0);
    }

    public function test_el_usuario_inicia_sesion_con_su_contrasena(): void
    {
        $user = User::factory()->create(['password' => 'colmena123']);

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'colmena123'])
            ->assertOk()
            ->assertJsonStructure(['user', 'token']);
    }

    public function test_con_la_contrasena_mal_no_entra(): void
    {
        $user = User::factory()->create(['password' => 'colmena123']);

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'otra-cosa'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_la_api_sin_sesion_da_401_aunque_no_se_pida_json(): void
    {
        // Como al abrir la URL en el navegador: get() en vez de getJson(), sin cabecera Accept
        $this->get('/api/user')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Unauthenticated.');
    }
}
