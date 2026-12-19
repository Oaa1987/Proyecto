<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class RecuperarPasswordTest extends TestCase
{
    use RefreshDatabase;

    private function restablecer(string $token, string $email, string $password = 'nueva-clave-123'): TestResponse
    {
        return $this->postJson('/api/password/restablecer', [
            'token' => $token,
            'email' => $email,
            'password' => $password,
            'password_confirmation' => $password,
        ]);
    }

    public function test_envia_un_correo_en_espanol_con_el_enlace_a_la_web(): void
    {
        Notification::fake();
        app()->setLocale('es');
        config(['app.url' => 'https://nectara.es']);
        $user = User::factory()->create(['email' => 'ana+abejas@nectara.test']);

        // Una cabecera Host falsa no puede cambiar a qué web lleva el enlace
        $this->postJson('http://web-falsa.test/api/password/olvidada', ['email' => $user->email])->assertNoContent();

        Notification::assertSentTo($user, function (ResetPassword $aviso) use ($user) {
            $correo = $aviso->toMail($user);
            $this->assertSame('Elige una contraseña nueva', $correo->subject);
            $this->assertSame(
                "https://nectara.es/restablecer-contrasena#token={$aviso->token}&email=ana%2Babejas%40nectara.test",
                $correo->actionUrl
            );

            $html = (string) $correo->render();
            $this->assertStringContainsString('El enlace caduca en 60 minutos', $html);
            $this->assertStringContainsString('copia esta dirección', $html);

            return true;
        });
    }

    public function test_con_un_email_sin_cuenta_responde_lo_mismo_y_no_envia_nada(): void
    {
        Notification::fake();

        $this->postJson('/api/password/olvidada', ['email' => 'nadie@nectara.test'])->assertNoContent();

        Notification::assertNothingSent();
    }

    public function test_si_se_pide_dos_veces_seguidas_solo_sale_un_correo(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->postJson('/api/password/olvidada', ['email' => $user->email])->assertNoContent();
        $this->postJson('/api/password/olvidada', ['email' => $user->email])->assertNoContent();

        Notification::assertSentToTimes($user, ResetPassword::class, 1);
    }

    public function test_cambia_la_contrasena_cierra_las_sesiones_y_el_enlace_no_vale_otra_vez(): void
    {
        $user = User::factory()->create();
        $user->createToken('movil');
        $token = Password::createToken($user);

        $this->restablecer($token, $user->email)->assertNoContent();

        $this->assertTrue(Hash::check('nueva-clave-123', $user->fresh()->password));
        $this->assertSame(0, $user->tokens()->count());

        $this->restablecer($token, $user->email, 'otra-clave-456')->assertJsonValidationErrors('token');
        $this->assertTrue(Hash::check('nueva-clave-123', $user->fresh()->password));
    }

    public function test_recuperar_la_contrasena_tambien_confirma_el_email(): void
    {
        $user = User::factory()->unverified()->create();

        $this->restablecer('inventado', $user->email)->assertJsonValidationErrors('token');
        $this->assertNull($user->fresh()->email_verified_at);

        $this->restablecer(Password::createToken($user), $user->email)->assertNoContent();
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_el_enlace_caduca_a_los_60_minutos(): void
    {
        $user = User::factory()->create();
        $token = Password::createToken($user);

        $this->travel(61)->minutes();

        $this->restablecer($token, $user->email)->assertJsonValidationErrors('token');
        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_el_enlace_de_una_cuenta_no_sirve_para_otra(): void
    {
        $user = User::factory()->create();
        $victima = User::factory()->create();
        Password::createToken($victima);

        $ajena = $this->restablecer(Password::createToken($user), $victima->email)->assertUnprocessable();
        $sinCuenta = $this->restablecer('inventado', 'nadie@nectara.test')->assertUnprocessable();

        // Mismo error: tampoco aquí se sabe qué emails tienen cuenta
        $this->assertSame($ajena->json(), $sinCuenta->json());
        $this->assertTrue(Hash::check('password', $victima->fresh()->password));
    }

    public function test_no_acepta_una_contrasena_filtrada_y_el_enlace_sigue_valiendo(): void
    {
        $user = User::factory()->create();
        $token = Password::createToken($user);
        $this->contrasenaFiltrada('nueva-clave-123');

        $this->restablecer($token, $user->email)->assertJsonValidationErrors(['password' => 'filtración']);

        $this->assertTrue(Password::tokenExists($user, $token));
    }

    public function test_limita_los_intentos_sin_gastar_los_del_login(): void
    {
        for ($i = 0; $i < 6; $i++) {
            $this->restablecer('inventado', 'nadie@nectara.test')->assertUnprocessable();
        }

        $this->restablecer('inventado', 'nadie@nectara.test')->assertTooManyRequests();
        $this->postJson('/api/login', [])->assertUnprocessable();
    }
}
