<?php

namespace Tests\Feature;

use App\Models\Material;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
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
}
