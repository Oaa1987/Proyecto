<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\Bienvenida;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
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
            ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token'])
            // null, no ausente: con ese dato la web enseña el aviso de confirmar el email
            ->assertJsonPath('user', fn (array $user) => array_key_exists('email_verified_at', $user) && $user['email_verified_at'] === null);

        $this->assertDatabaseHas('users', ['email' => 'ana@example.com', 'plan' => 'gratis', 'rol' => 'apicultor']);
    }

    public function test_al_registrarse_recibe_un_correo_de_bienvenida_con_el_enlace_a_la_web(): void
    {
        Notification::fake();
        config(['app.url' => 'https://nectara.es']);

        // Una cabecera Host falsa no puede cambiar a qué web lleva el enlace
        $this->postJson('http://web-falsa.test/api/register', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
            'acepta_privacidad' => true,
        ])->assertCreated();

        $user = User::sole();
        Notification::assertSentToTimes($user, Bienvenida::class, 1);

        $correo = (new Bienvenida)->toMail($user);
        $this->assertStringStartsWith('https://nectara.es/verificar-correo#', $correo->actionUrl);
        $this->assertNull($user->email_verified_at);
        $this->assertStringContainsString('a la colmena, Ana!', (string) $correo->render());
    }

    public function test_el_correo_de_bienvenida_no_lleva_un_nombre_con_enlaces(): void
    {
        foreach (['Premio en estafa.example', '[Cobrar](https://estafa.example)'] as $nombre) {
            $correo = (new Bienvenida)->toMail(User::factory()->create(['name' => $nombre]));

            $this->assertStringNotContainsString('estafa', (string) $correo->render());
        }
    }

    public function test_no_se_registra_con_una_contrasena_filtrada(): void
    {
        Notification::fake();
        $this->contrasenaFiltrada('colmena123');

        $this->postJson('/api/register', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
            'acepta_privacidad' => true,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password' => 'filtración']);

        $this->assertDatabaseCount('users', 0);
        Notification::assertNothingSent();
    }

    public function test_un_bot_que_rellena_el_campo_trampa_no_se_registra(): void
    {
        // "sitio_web" es el honeypot: una persona no lo ve, un bot rellena todos los campos
        $this->postJson('/api/register', [
            'name' => 'Bot',
            'email' => 'bot@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
            'acepta_privacidad' => true,
            'sitio_web' => 'https://spam.example',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('sitio_web');

        $this->assertDatabaseCount('users', 0);
    }

    public function test_con_el_campo_trampa_vacio_se_registra_con_normalidad(): void
    {
        // Así llega desde la web: el campo existe, pero vacío
        $this->postJson('/api/register', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'password' => 'colmena123',
            'password_confirmation' => 'colmena123',
            'acepta_privacidad' => true,
            'sitio_web' => '',
        ])->assertCreated();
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
