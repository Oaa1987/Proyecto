<?php

namespace Tests\Feature;

use App\Models\Alimentacion;
use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ColmenaTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_dueno_edita_su_colmena(): void
    {
        $user = User::factory()->create();
        $apiario = Apiario::factory()->for($user)->create();
        $colmena = Colmena::factory()->for($apiario)->create();

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", [
                'codigo' => 'NuevoCodigo',
                'tipo' => 'layens',
                'estado' => 'huerfana',
                'notas' => 'Notas actualizadas',
            ])
            ->assertOk();

        $this->assertDatabaseHas('colmenas', [
            'id' => $colmena->id,
            'codigo' => 'NuevoCodigo',
            'tipo' => 'layens',
            'estado' => 'huerfana',
            'notas' => 'Notas actualizadas',
        ]);
    }

    public function test_se_puede_guardar_sin_cambiar_el_codigo(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'El mismo']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", ['codigo' => 'El mismo', 'tipo' => 'dadant', 'estado' => 'activa'])
            ->assertOk();

        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id, 'tipo' => 'dadant']);
    }

    public function test_no_se_puede_repetir_codigo_en_el_mismo_apiario(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'Libre']);
        Colmena::factory()->for($colmena->apiario)->create(['codigo' => 'Ocupado']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", ['codigo' => 'Ocupado', 'tipo' => 'langstroth', 'estado' => 'activa'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['codigo']);

        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id, 'codigo' => 'Libre']);
    }

    public function test_se_puede_repetir_codigo_en_otro_apiario(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'Libre']);
        // Otro apiario del mismo usuario con una colmena que ya usa el código
        $otroApiario = Apiario::factory()->for($colmena->apiario->user)->create();
        Colmena::factory()->for($otroApiario)->create(['codigo' => 'S-01']);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", ['codigo' => 'S-01', 'tipo' => 'langstroth', 'estado' => 'activa'])
            ->assertOk();

        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id, 'codigo' => 'S-01']);
    }

    public function test_un_usuario_ajeno_no_puede_ver_la_ficha(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'SECRETA-1']);

        // 404 y no 403: al ajeno se le responde como si la colmena no existiera
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson("/api/colmenas/{$colmena->id}")
            ->assertNotFound()
            ->assertDontSee('SECRETA-1');

        // El dueño de su apiario sí la ve
        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->getJson("/api/colmenas/{$colmena->id}")
            ->assertOk()
            ->assertJsonPath('codigo', 'SECRETA-1');
    }

    public function test_un_usuario_ajeno_no_puede_editarla(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'Original']);

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", ['codigo' => 'Robada', 'tipo' => 'langstroth', 'estado' => 'activa'])
            ->assertNotFound();

        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id, 'codigo' => 'Original']);
    }

    public function test_la_fecha_de_alta_llega_sin_hora(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/colmenas/{$colmena->id}", [
                'codigo' => $colmena->codigo,
                'tipo' => 'langstroth',
                'estado' => 'activa',
                'fecha_alta' => '2026-11-02',
            ])
            // Con 'date' a secas llegaría "2026-11-01T23:00:00.000000Z" (un día antes)
            ->assertJsonPath('fecha_alta', '2026-11-02');
    }

    public function test_el_dueno_borra_su_colmena_y_su_historial(): void
    {
        $colmena = Colmena::factory()->create();
        $alimentacion = Alimentacion::factory()->for($colmena)->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->deleteJson("/api/colmenas/{$colmena->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('colmenas', ['id' => $colmena->id]);
        $this->assertDatabaseMissing('alimentaciones', ['id' => $alimentacion->id]);
    }

    public function test_un_usuario_ajeno_no_puede_borrarla(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->deleteJson("/api/colmenas/{$colmena->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('colmenas', ['id' => $colmena->id]);
    }

    public function test_no_se_anaden_colmenas_al_apiario_de_otro(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'C-01', 'tipo' => 'layens'])
            ->assertNotFound();

        $this->assertDatabaseCount('colmenas', 0);
    }

    public function test_crea_una_colmena_y_la_devuelve_en_una_lista(): void
    {
        $apiario = Apiario::factory()->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'Reina Vieja', 'tipo' => 'layens'])
            ->assertCreated()
            ->assertJsonCount(1)
            ->assertJsonPath('0.codigo', 'Reina Vieja')
            ->assertJsonPath('0.estado', 'activa');
    }

    public function test_crea_50_colmenas_numeradas_desde_el_codigo_dado(): void
    {
        // Premium: la cuenta gratis no pasa de 20 colmenas (LimitesCuentaGratisTest)
        $apiario = Apiario::factory()->for(User::factory()->premium())->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'S-04', 'tipo' => 'dadant', 'cantidad' => 50])
            ->assertCreated()
            ->assertJsonCount(50)
            ->assertJsonPath('0.codigo', 'S-04')
            ->assertJsonPath('5.codigo', 'S-09')
            ->assertJsonPath('6.codigo', 'S-10')
            ->assertJsonPath('49.codigo', 'S-53');

        $this->assertSame(50, $apiario->colmenas()->where('tipo', 'dadant')->count());
    }

    public function test_la_serie_salta_los_codigos_que_ya_existen(): void
    {
        $apiario = Apiario::factory()->create();
        Colmena::factory()->for($apiario)->create(['codigo' => 'S-04']);
        Colmena::factory()->for($apiario)->create(['codigo' => 's-07']); // en minúsculas también cuenta

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'S-04', 'tipo' => 'dadant', 'cantidad' => 5])
            ->assertCreated()
            ->assertJsonCount(3)
            ->assertJsonPath('*.codigo', ['S-05', 'S-06', 'S-08']);

        $this->assertSame(5, $apiario->colmenas()->count());
    }

    public function test_si_ya_existen_todas_las_de_la_serie_no_se_crea_ninguna(): void
    {
        $apiario = Apiario::factory()->create();
        Colmena::factory()->for($apiario)->create(['codigo' => 'S-01']);
        Colmena::factory()->for($apiario)->create(['codigo' => 'S-02']);

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'S-01', 'tipo' => 'dadant', 'cantidad' => 2])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['codigo' => 'Ya existen todas']);

        $this->assertSame(2, $apiario->colmenas()->count());
    }

    public function test_no_se_crean_mas_de_50_ni_varias_sin_numero_al_final(): void
    {
        $apiario = Apiario::factory()->create();
        $this->actingAs($apiario->user, 'sanctum');

        $this->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'S-01', 'tipo' => 'dadant', 'cantidad' => 51])
            ->assertJsonValidationErrors(['cantidad']);
        $this->postJson("/api/apiarios/{$apiario->id}/colmenas", ['codigo' => 'Sin número', 'tipo' => 'dadant', 'cantidad' => 3])
            ->assertJsonValidationErrors(['codigo']);

        $this->assertDatabaseCount('colmenas', 0);
    }
}
