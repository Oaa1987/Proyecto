<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UpdatePasswordTest extends TestCase
{
    use RefreshDatabase;

    public function test_cambia_la_contrasena_y_cierra_los_otros_dispositivos(): void
    {
        $user = User::factory()->create(); // contraseña de la factory: "password"
        $tokenActual = $user->createToken('este')->plainTextToken;
        $user->createToken('otro-movil');

        // Con el token de verdad (no actingAs) para poder distinguir esta sesión de las otras
        $this->withToken($tokenActual)
            ->putJson('/api/user/password', [
                'current_password' => 'password',
                'password' => 'nueva-clave-123',
                'password_confirmation' => 'nueva-clave-123',
            ])
            ->assertNoContent();

        $this->assertTrue(Hash::check('nueva-clave-123', $user->fresh()->password));
        $this->assertSame(1, $user->tokens()->count()); // solo queda el de esta sesión
    }

    public function test_no_cambia_a_una_contrasena_filtrada(): void
    {
        $user = User::factory()->create();
        $this->contrasenaFiltrada('nueva-clave-123');

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/password', [
                'current_password' => 'password',
                'password' => 'nueva-clave-123',
                'password_confirmation' => 'nueva-clave-123',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password' => 'filtración']);

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_con_la_contrasena_actual_incorrecta_no_cambia(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/password', [
                'current_password' => 'no-es-esta',
                'password' => 'nueva-clave-123',
                'password_confirmation' => 'nueva-clave-123',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_la_confirmacion_tiene_que_coincidir(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/user/password', [
                'current_password' => 'password',
                'password' => 'nueva-clave-123',
                'password_confirmation' => 'otra-distinta',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }
}
