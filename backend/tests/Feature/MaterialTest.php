<?php

namespace Tests\Feature;

use App\Http\Requests\EnvasarRequest;
use App\Models\Material;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MaterialTest extends TestCase
{
    use RefreshDatabase;

    public function test_cada_usuario_tiene_su_propio_inventario(): void
    {
        $user = User::factory()->create();
        Material::factory()->create(); // de otro usuario

        $bote = $user->materiales()->create(['grupo' => 'envasado', 'nombre' => 'Botes de cristal', 'medida' => '500 g', 'cantidad' => 40]);

        $this->assertSame([$bote->id], $user->materiales()->pluck('id')->all());
    }

    public function test_solo_el_dueno_puede_corregir_o_borrar_un_material(): void
    {
        $material = Material::factory()->create();
        $otro = User::factory()->create();

        foreach (['update', 'delete'] as $accion) {
            $this->assertTrue(Gate::forUser($material->user)->allows($accion, $material));
            // 404 y no 403: no se confirma que el material existe
            $this->assertSame(404, Gate::forUser($otro)->inspect($accion, $material)->status());
        }
    }

    public function test_al_eliminar_la_cuenta_se_borra_su_inventario(): void
    {
        $material = Material::factory()->create();

        $this->actingAs($material->user, 'sanctum')
            ->deleteJson('/api/user', ['password' => 'password'])
            ->assertNoContent();

        $this->assertModelMissing($material);
    }

    public function test_el_listado_solo_trae_lo_propio_ordenado_y_sin_campos_internos(): void
    {
        $user = User::factory()->create();
        Material::factory()->create(); // de otro usuario
        $tapas = Material::factory()->for($user)->create(['nombre' => 'Tapas']);
        $bote = Material::factory()->for($user)->create(['nombre' => 'Botes de cristal', 'medida' => '500 g', 'cantidad' => 40]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/materiales')
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('1.id', $tapas->id)
            ->assertExactJsonStructure([['id', 'grupo', 'nombre', 'medida', 'cantidad', 'minimo', 'precio', 'proveedor', 'notas'], ['id', 'grupo', 'nombre', 'medida', 'cantidad', 'minimo', 'precio', 'proveedor', 'notas']])
            ->assertJsonPath('0.id', $bote->id)
            ->assertJsonPath('0.cantidad', 40);
    }

    public function test_crea_un_material_a_nombre_de_quien_lo_pide(): void
    {
        $user = User::factory()->create();
        $otro = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales', $this->datos(['user_id' => $otro->id, 'minimo' => 5, 'precio' => 0.35, 'proveedor' => 'Apícola Sierra']))
            ->assertCreated()
            ->assertJsonPath('nombre', 'Cuadros')
            ->assertJsonPath('minimo', 5)
            ->assertJsonPath('precio', '0.35')
            ->assertJsonPath('proveedor', 'Apícola Sierra');

        $this->assertDatabaseHas('materiales', ['user_id' => $user->id, 'nombre' => 'Cuadros', 'cantidad' => 10, 'minimo' => 5, 'proveedor' => 'Apícola Sierra']);
        $this->assertSame(0, $otro->materiales()->count());
    }

    public function test_guarda_productos_pero_no_se_pueden_gastar_al_envasar(): void
    {
        $user = User::factory()->create();

        $miel = $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales', $this->datos(['grupo' => 'producto', 'nombre' => 'Miel', 'medida' => '500 g', 'cantidad' => 40, 'precio' => 6.5]))
            ->assertCreated()
            ->assertJsonPath('grupo', 'producto')
            ->json('id');

        $this->postJson('/api/materiales/envasar', ['botes' => 1, 'materiales' => [$miel]])
            ->assertJsonValidationErrors('materiales.0');

        $this->assertDatabaseHas('materiales', ['id' => $miel, 'cantidad' => 40]);
    }

    #[DataProvider('datosNoValidos')]
    public function test_rechaza_datos_no_validos(string $campo, mixed $valor): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/materiales', $this->datos([$campo => $valor]))
            ->assertUnprocessable()
            ->assertOnlyJsonValidationErrors($campo);

        $this->assertDatabaseEmpty('materiales');
    }

    /**
     * @return array<string, array{string, mixed}>
     */
    public static function datosNoValidos(): array
    {
        return [
            'cantidad negativa' => ['cantidad', -1],
            'cantidad con decimales' => ['cantidad', 2.5],
            'sin cantidad' => ['cantidad', null],
            'cantidad que no cabe' => ['cantidad', 1000000],
            'mínimo negativo' => ['minimo', -1],
            'mínimo con decimales' => ['minimo', 2.5],
            'grupo inventado' => ['grupo', 'cocina'],
            'sin nombre' => ['nombre', ''],
            'medida que no es texto' => ['medida', ['Layens']],
            'precio negativo' => ['precio', -1],
            'precio con tres decimales' => ['precio', 0.355],
            'precio que no cabe' => ['precio', 1000000],
            'precio que no es número' => ['precio', 'barato'],
            'proveedor demasiado largo' => ['proveedor', str_repeat('a', 101)],
        ];
    }

    public function test_no_repite_nombre_y_medida_en_el_mismo_inventario(): void
    {
        $user = User::factory()->create();
        Material::factory()->create(['nombre' => 'Cuadros', 'medida' => 'Dadant']); // de otro: no cuenta
        Material::factory()->for($user)->create(['nombre' => 'Cuadros', 'medida' => 'Layens']);
        Material::factory()->for($user)->create(['nombre' => 'Etiquetas', 'medida' => null]);
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/materiales', $this->datos(['medida' => 'Layens']))->assertJsonValidationErrors('nombre');
        // Sin medida también cuenta como repetido, aunque llegue como texto vacío
        $this->postJson('/api/materiales', $this->datos(['nombre' => 'Etiquetas', 'medida' => '']))->assertJsonValidationErrors('nombre');
        $this->postJson('/api/materiales', $this->datos(['medida' => 'Dadant']))->assertCreated();
        $this->postJson('/api/materiales', $this->datos(['medida' => null]))->assertCreated();
    }

    public function test_corrige_un_material_sin_cambiarle_el_nombre(): void
    {
        $material = Material::factory()->create(['nombre' => 'Cuadros', 'medida' => 'Layens', 'cantidad' => 10]);
        Material::factory()->for($material->user)->create(['nombre' => 'Cuadros', 'medida' => 'Dadant']);
        $this->actingAs($material->user, 'sanctum');

        $this->putJson("/api/materiales/{$material->id}", $this->datos(['medida' => 'Layens', 'cantidad' => 0]))
            ->assertOk()
            ->assertJsonPath('cantidad', 0);
        $this->putJson("/api/materiales/{$material->id}", $this->datos(['medida' => 'Dadant']))
            ->assertJsonValidationErrors('nombre');

        $this->assertSame('Layens', $material->fresh()->medida);
    }

    public function test_borra_un_material(): void
    {
        $material = Material::factory()->create();

        $this->actingAs($material->user, 'sanctum')
            ->deleteJson("/api/materiales/{$material->id}")
            ->assertNoContent();

        $this->assertModelMissing($material);
    }

    public function test_el_material_de_otro_responde_404_y_no_cambia(): void
    {
        $material = Material::factory()->create(['cantidad' => 7]);
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->putJson("/api/materiales/{$material->id}", $this->datos())->assertNotFound();
        $this->deleteJson("/api/materiales/{$material->id}")->assertNotFound();

        $this->assertSame(7, $material->fresh()->cantidad);
    }

    public function test_sin_sesion_o_como_admin_no_hay_inventario(): void
    {
        $this->getJson('/api/materiales')->assertUnauthorized();

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->getJson('/api/materiales')
            ->assertForbidden();
    }

    public function test_envasar_resta_un_bote_tapa_y_etiqueta_por_cada_bote_llenado(): void
    {
        $user = User::factory()->create();
        $botes = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Botes de cristal', 'cantidad' => 40]);
        $tapas = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Tapas', 'cantidad' => 30]);
        $etiquetas = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Etiquetas', 'cantidad' => 100]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales/envasar', ['botes' => 12, 'materiales' => [$botes->id, $tapas->id]])
            ->assertOk()
            ->assertJsonCount(3);

        $this->assertSame(28, $botes->fresh()->cantidad);
        $this->assertSame(18, $tapas->fresh()->cantidad);
        $this->assertSame(100, $etiquetas->fresh()->cantidad);
    }

    public function test_envasar_sin_bastante_material_no_descuenta_nada(): void
    {
        $user = User::factory()->create();
        $botes = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Botes de cristal', 'medida' => '500 g', 'cantidad' => 40]);
        $tapas = Material::factory()->for($user)->create(['grupo' => 'envasado', 'nombre' => 'Tapas', 'medida' => null, 'cantidad' => 5]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales/envasar', ['botes' => 12, 'materiales' => [$botes->id, $tapas->id]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['botes' => 'No hay bastante: Tapas (quedan 5).']);

        $this->assertSame(40, $botes->fresh()->cantidad);
        $this->assertSame(5, $tapas->fresh()->cantidad);
    }

    public function test_envasar_no_descuenta_nada_si_otra_peticion_gasta_el_material_tras_validar(): void
    {
        $user = User::factory()->create();
        $botes = Material::factory()->for($user)->create(['grupo' => 'envasado', 'cantidad' => 40]);
        $tapas = Material::factory()->for($user)->create(['grupo' => 'envasado', 'cantidad' => 30]);

        // Se ejecuta justo después de validar: simula otra petición que gasta las tapas
        $this->app->afterResolving(EnvasarRequest::class, fn () => $tapas->update(['cantidad' => 5]));

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales/envasar', ['botes' => 12, 'materiales' => [$botes->id, $tapas->id]])
            ->assertJsonValidationErrors(['botes' => 'Otro cambio acaba de gastar ese material. Vuelve a intentarlo.']);

        $this->assertSame(40, $botes->fresh()->cantidad);
        $this->assertSame(5, $tapas->fresh()->cantidad);
    }

    public function test_envasar_admite_como_mucho_50_materiales(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/materiales/envasar', ['botes' => 1, 'materiales' => range(1, 51)])
            ->assertJsonValidationErrors('materiales');
    }

    public function test_envasar_rechaza_material_de_otro_o_del_colmenar(): void
    {
        $user = User::factory()->create();
        $ajeno = Material::factory()->create(['grupo' => 'envasado', 'cantidad' => 50]);
        $cuadros = Material::factory()->for($user)->create(['cantidad' => 50]); // colmenar

        foreach ([$ajeno, $cuadros] as $material) {
            $this->actingAs($user, 'sanctum')
                ->postJson('/api/materiales/envasar', ['botes' => 1, 'materiales' => [$material->id]])
                ->assertJsonValidationErrors('materiales.0');

            $this->assertSame(50, $material->fresh()->cantidad);
        }
    }

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function datos(array $cambios = []): array
    {
        return [...['grupo' => 'colmenar', 'nombre' => 'Cuadros', 'medida' => null, 'cantidad' => 10, 'minimo' => null, 'precio' => null, 'proveedor' => null, 'notas' => null], ...$cambios];
    }
}
