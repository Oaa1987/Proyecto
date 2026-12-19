<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class VerificarEmailTest extends TestCase
{
    use RefreshDatabase;

    /**
     * La llamada que hace la página de React con lo que va detrás de # en el enlace del correo.
     */
    private function rutaDelEnlace(User $user): string
    {
        return '/api/email/verificar?'.parse_url($user->enlaceVerificacion(), PHP_URL_FRAGMENT);
    }

    public function test_el_enlace_confirma_el_email_sin_sesion_y_desde_cualquier_dominio(): void
    {
        $user = User::factory()->unverified()->create();
        $otro = User::factory()->unverified()->create();

        $this->postJson('https://nectara.es'.$this->rutaDelEnlace($user))->assertNoContent();

        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertNull($otro->fresh()->email_verified_at);
    }

    public function test_abrir_el_enlace_otra_vez_no_da_error_ni_cambia_la_fecha(): void
    {
        $user = User::factory()->create(['email_verified_at' => '2026-01-01 10:00:00']);

        $this->postJson($this->rutaDelEnlace($user))->assertNoContent();

        $this->assertSame('2026-01-01 10:00:00', $user->fresh()->email_verified_at->toDateTimeString());
    }

    public function test_un_enlace_manipulado_no_confirma_otra_cuenta(): void
    {
        $user = User::factory()->unverified()->create();
        $victima = User::factory()->unverified()->create();

        $ruta = str_replace(
            ["id={$user->id}&", sha1($user->email)],
            ["id={$victima->id}&", sha1($victima->email)],
            $this->rutaDelEnlace($user),
            $cambios
        );
        $this->assertSame(2, $cambios);

        $this->postJson($ruta)->assertJsonValidationErrors('enlace');
        $this->postJson('/api/email/verificar')->assertJsonValidationErrors('enlace');
        $this->assertNull($victima->fresh()->email_verified_at);
    }

    public function test_el_enlace_caduca_a_las_24_horas(): void
    {
        $user = User::factory()->unverified()->create();
        $ruta = $this->rutaDelEnlace($user);

        $this->travel(25)->hours();

        $this->postJson($ruta)->assertJsonValidationErrors('enlace');
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_el_enlace_de_un_email_anterior_no_confirma_el_nuevo(): void
    {
        $user = User::factory()->unverified()->create();
        $ruta = $this->rutaDelEnlace($user);
        $user->update(['email' => 'nuevo@nectara.test']);

        $this->postJson($ruta)->assertJsonValidationErrors('enlace');
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_reenvia_el_correo_en_espanol_con_el_enlace_a_la_web(): void
    {
        Notification::fake();
        app()->setLocale('es');
        config(['app.url' => 'https://nectara.es']);
        $user = User::factory()->unverified()->create();

        // Una cabecera Host falsa no puede cambiar a qué web lleva el enlace
        $this->actingAs($user, 'sanctum')->postJson('http://web-falsa.test/api/email/reenviar')->assertNoContent();

        Notification::assertSentTo($user, function (VerifyEmail $aviso) use ($user) {
            $correo = $aviso->toMail($user);
            $this->assertSame('Confirma tu email', $correo->subject);
            $this->assertStringStartsWith('https://nectara.es/verificar-correo#', $correo->actionUrl);
            $this->assertStringContainsString('caduca en 24 horas', (string) $correo->render());

            return true;
        });
    }

    public function test_no_reenvia_nada_si_ya_esta_confirmado_o_no_hay_sesion(): void
    {
        Notification::fake();

        $this->postJson('/api/email/reenviar')->assertUnauthorized();
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/email/reenviar')->assertNoContent();

        Notification::assertNothingSent();
    }

    public function test_solo_se_puede_reenviar_tres_veces_por_hora(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create();

        for ($i = 0; $i < 3; $i++) {
            $this->actingAs($user, 'sanctum')->postJson('/api/email/reenviar')->assertNoContent();
        }

        $this->actingAs($user, 'sanctum')->postJson('/api/email/reenviar')->assertTooManyRequests();
        Notification::assertSentToTimes($user, VerifyEmail::class, 3);
    }

    public function test_sin_confirmar_no_se_puede_usar_maia_pero_si_el_resto(): void
    {
        Http::fake();
        $user = User::factory()->unverified()->create();
        $this->actingAs($user, 'sanctum');

        foreach (['/api/asistente' => ['pregunta' => '¿Qué hago?'], '/api/asistente/revision' => ['dictado' => 'Reina vista'], '/api/tareas/generar' => []] as $ruta => $datos) {
            $this->postJson($ruta, $datos)
                ->assertForbidden()
                ->assertJsonPath('message', 'Para usar MaIA, confirma antes tu email con el enlace que te hemos enviado por correo.');
        }

        Http::assertNothingSent();
        $this->assertSame(0, $user->fresh()->usos_ia);

        // Lo que no llama a la IA sigue abierto
        foreach (['/api/apiarios', '/api/asistente', '/api/tareas'] as $ruta) {
            $this->getJson($ruta)->assertOk();
        }
    }

    public function test_la_migracion_confirma_las_cuentas_que_ya_existian(): void
    {
        $antigua = User::factory()->unverified()->create();
        $confirmada = User::factory()->create(['email_verified_at' => '2026-01-01 10:00:00']);

        (require glob(database_path('migrations/*_marcar_usuarios_existentes_como_verificados.php'))[0])->up();

        $this->assertNotNull($antigua->fresh()->email_verified_at);
        $this->assertSame('2026-01-01 10:00:00', $confirmada->fresh()->email_verified_at->toDateTimeString());
    }
}
