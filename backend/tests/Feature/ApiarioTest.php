<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class ApiarioTest extends TestCase
{
    use RefreshDatabase;

    public function test_solo_el_dueno_puede_modificar_su_apiario(): void
    {
        $apiario = Apiario::factory()->create();
        $dueno = $apiario->user;
        $otro = User::factory()->create();

        $this->assertSame(404, Gate::forUser($otro)->inspect('update', $apiario)->status());
        $this->assertTrue(Gate::forUser($dueno)->inspect('update', $apiario)->allowed());
        $this->assertFalse(Gate::forUser($otro)->inspect('update', $apiario)->allowed());
    }

    public function test_el_dueno_edita_su_apiario(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'Viejo']);

        $this->actingAs($apiario->user, 'sanctum')
            ->putJson("/api/apiarios/{$apiario->id}", ['nombre' => 'Nuevo', 'ubicacion' => 'Quiroga'])
            ->assertOk()
            ->assertJsonPath('nombre', 'Nuevo');

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id, 'ubicacion' => 'Quiroga']);
    }

    public function test_se_puede_guardar_sin_cambiar_el_nombre(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'El mismo']);

        $this->actingAs($apiario->user, 'sanctum')
            ->putJson("/api/apiarios/{$apiario->id}", ['nombre' => 'El mismo', 'ubicacion' => 'Otra'])
            ->assertOk();

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id, 'ubicacion' => 'Otra']);
    }

    public function test_no_se_puede_repetir_nombre_en_tus_apiarios(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'Libre']);
        Apiario::factory()->create(['user_id' => $apiario->user_id, 'nombre' => 'Ocupado']);

        $this->actingAs($apiario->user, 'sanctum')
            ->putJson("/api/apiarios/{$apiario->id}", ['nombre' => 'Ocupado'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre']);

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id, 'nombre' => 'Libre']);
    }

    public function test_el_dueno_borra_su_apiario_y_sus_colmenas(): void
    {
        $colmena = Colmena::factory()->create();
        $apiario = $colmena->apiario;

        $this->actingAs($apiario->user, 'sanctum')
            ->deleteJson("/api/apiarios/{$apiario->id}", ['password' => 'password'])
            ->assertNoContent();

        $this->assertDatabaseMissing('apiarios', ['id' => $apiario->id]);
        $this->assertDatabaseMissing('colmenas', ['id' => $colmena->id]);
    }

    public function test_un_usuario_ajeno_no_puede_ver_la_ficha(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'Apiario secreto']);

        // 404 y no 403: al ajeno se le responde como si el apiario no existiera
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson("/api/apiarios/{$apiario->id}")
            ->assertNotFound()
            ->assertDontSee('Apiario secreto');

        // Su dueño sí la ve
        $this->actingAs($apiario->user, 'sanctum')
            ->getJson("/api/apiarios/{$apiario->id}")
            ->assertOk()
            ->assertJsonPath('nombre', 'Apiario secreto');
    }

    public function test_un_usuario_ajeno_no_puede_editarlo(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'Mio']);

        // Datos vacíos a propósito: el permiso tiene que comprobarse antes que la validación
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->putJson("/api/apiarios/{$apiario->id}", [])
            ->assertNotFound();

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id, 'nombre' => 'Mio']);
    }

    public function test_un_usuario_ajeno_no_puede_borrarlo(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->deleteJson("/api/apiarios/{$apiario->id}", ['password' => 'password'])
            ->assertNotFound();

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id]);
    }

    public function test_con_la_contrasena_incorrecta_no_se_borra_el_apiario(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->deleteJson("/api/apiarios/{$apiario->id}", ['password' => 'mala'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->assertDatabaseHas('apiarios', ['id' => $apiario->id]);
    }

    public function test_el_usuario_crea_un_apiario_a_su_nombre(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/apiarios', ['nombre' => 'Monte Alto'])
            ->assertCreated();

        $this->assertDatabaseHas('apiarios', ['nombre' => 'Monte Alto', 'user_id' => $user->id]);
    }
}
