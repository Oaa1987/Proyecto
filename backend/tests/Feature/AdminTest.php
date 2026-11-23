<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_admin_ve_las_cuentas_con_sus_apiarios_colmenas_y_los_totales(): void
    {
        $admin = User::factory()->admin()->create();
        $apiario = Apiario::factory()->create();
        Colmena::factory()->count(2)->for($apiario)->create();
        Colmena::factory()->create(); // otra cuenta, con su propio apiario

        $respuesta = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/usuarios')
            ->assertOk()
            ->assertJsonPath('totales', ['usuarios' => 3, 'apiarios' => 2, 'colmenas' => 3])
            ->assertJsonCount(3, 'usuarios');

        $cuenta = collect($respuesta->json('usuarios'))->firstWhere('id', $apiario->user_id);
        $this->assertSame($apiario->user->email, $cuenta['email']);
        $this->assertSame(1, $cuenta['apiarios_count']);
        $this->assertSame(2, $cuenta['colmenas_count']);
    }

    public function test_la_lista_no_lleva_contrasenas_ni_otros_datos_de_la_cuenta(): void
    {
        $admin = User::factory()->admin()->create();

        $cuenta = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/usuarios')
            ->assertOk()
            ->json('usuarios.0');

        $this->assertEqualsCanonicalizing(
            ['id', 'name', 'email', 'rol', 'created_at', 'apiarios_count', 'colmenas_count'],
            array_keys($cuenta),
        );
    }

    public function test_un_apicultor_no_puede_entrar_en_la_administracion(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/admin/usuarios')
            ->assertForbidden();
    }

    public function test_sin_sesion_no_se_puede_entrar_en_la_administracion(): void
    {
        $this->getJson('/api/admin/usuarios')->assertUnauthorized();
    }
}
