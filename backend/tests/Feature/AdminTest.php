<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_admin_ve_las_cuentas_solo_con_sus_datos_generales(): void
    {
        $admin = User::factory()->admin()->create();
        $apicultor = User::factory()->create();

        $respuesta = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/usuarios')
            ->assertOk()
            ->assertJsonCount(2);

        $cuenta = collect($respuesta->json())->firstWhere('id', $apicultor->id);
        $this->assertSame($apicultor->email, $cuenta['email']);
        // Nada de contraseñas ni de otros campos de la cuenta
        $this->assertEqualsCanonicalizing(['id', 'name', 'email', 'rol', 'created_at'], array_keys($cuenta));
    }

    public function test_un_apicultor_no_puede_entrar_en_la_administracion(): void
    {
        $otro = User::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/admin/usuarios')
            ->assertForbidden();

        $this->deleteJson("/api/admin/usuarios/{$otro->id}", ['password' => 'password'])->assertForbidden();
        $this->assertModelExists($otro);
    }

    public function test_sin_sesion_no_se_puede_entrar_en_la_administracion(): void
    {
        $this->getJson('/api/admin/usuarios')->assertUnauthorized();
        $this->deleteJson('/api/admin/usuarios/1')->assertUnauthorized();
    }

    public function test_el_admin_borra_un_apicultor_con_todos_sus_datos_y_sus_sesiones(): void
    {
        $admin = User::factory()->admin()->create();
        $colmena = Colmena::factory()->create();
        $apicultor = $colmena->apiario->user;
        $apicultor->createToken('nectara');
        // Queda en el log quién borró qué cuenta (solo ids)
        Log::shouldReceive('notice')->once()->with("Admin {$admin->id} borró la cuenta {$apicultor->id}");

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/usuarios/{$apicultor->id}", ['password' => 'password'])
            ->assertNoContent();

        $this->assertModelMissing($apicultor);
        $this->assertModelMissing($colmena->apiario);
        $this->assertModelMissing($colmena);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $apicultor->id]);
    }

    public function test_sin_la_contrasena_correcta_no_se_borra(): void
    {
        $admin = User::factory()->admin()->create();
        $apicultor = User::factory()->create();

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/usuarios/{$apicultor->id}", ['password' => 'otra-cosa'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('password');

        $this->assertModelExists($apicultor);
    }

    public function test_la_cuenta_admin_no_puede_gestionar_apiarios_ni_usar_maia(): void
    {
        $admin = User::factory()->admin()->create();
        $mensaje = 'La cuenta de administrador es para administrar: no puede gestionar apiarios, colmenas ni usar MaIA.';
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/resumen')->assertForbidden()->assertJsonPath('message', $mensaje);
        $this->getJson('/api/apiarios')->assertForbidden()->assertJsonPath('message', $mensaje);
        $this->postJson('/api/apiarios', ['nombre' => 'El del admin'])->assertForbidden();
        $this->postJson('/api/asistente', ['pregunta' => '¿Qué hago?'])->assertForbidden();
        $this->getJson('/api/tareas')->assertForbidden();
        $this->assertDatabaseCount('apiarios', 0);

        // Su propia cuenta sí la puede ver
        $this->getJson('/api/user')->assertOk();
    }

    public function test_el_apicultor_sigue_entrando_en_sus_rutas(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->getJson('/api/resumen')->assertOk();
        $this->getJson('/api/apiarios')->assertOk();
        $this->getJson('/api/tareas')->assertOk();
    }

    public function test_el_admin_no_puede_borrarse_a_si_mismo_ni_a_otro_admin(): void
    {
        $admin = User::factory()->admin()->create();
        $otroAdmin = User::factory()->admin()->create();
        Apiario::factory()->for($otroAdmin)->create();

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/usuarios/{$admin->id}", ['password' => 'password'])
            ->assertForbidden();
        $this->deleteJson("/api/admin/usuarios/{$otroAdmin->id}", ['password' => 'password'])
            ->assertForbidden();

        $this->assertModelExists($admin);
        $this->assertModelExists($otroAdmin);
    }
}
