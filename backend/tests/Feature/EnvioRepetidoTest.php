<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Al volver la red, el navegador puede enviar dos veces lo mismo: solo debe guardarse una.
 */
class EnvioRepetidoTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, array{string, array<string, mixed>}>
     */
    public static function registros(): array
    {
        return [
            'revisión' => ['revisiones', ['fecha' => '2026-11-02']],
            // En curso: al repetirlo no debe saltar "ya tiene un tratamiento en curso con ese producto"
            'tratamiento' => ['tratamientos', ['producto' => 'Apivar', 'fecha_inicio' => '2026-11-02']],
            'alimentación' => ['alimentaciones', ['fecha' => '2026-11-02', 'tipo' => 'candy', 'cantidad' => 1]],
        ];
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('registros')]
    public function test_un_envio_repetido_se_guarda_una_vez(string $tabla, array $datos): void
    {
        $colmena = Colmena::factory()->create();
        $datos['envio_id'] = (string) Str::uuid();
        $this->actingAs($colmena->apiario->user, 'sanctum');

        $id = $this->postJson("/api/colmenas/{$colmena->id}/{$tabla}", $datos)->assertCreated()->json('id');
        $this->postJson("/api/colmenas/{$colmena->id}/{$tabla}", $datos)->assertOk()->assertJsonPath('id', $id);

        $this->assertDatabaseCount($tabla, 1);
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('registros')]
    public function test_el_mismo_identificador_en_la_colmena_de_otro_no_choca(string $tabla, array $datos): void
    {
        $datos['envio_id'] = (string) Str::uuid();

        foreach (Colmena::factory()->count(2)->create() as $colmena) {
            $this->actingAs($colmena->apiario->user, 'sanctum')
                ->postJson("/api/colmenas/{$colmena->id}/{$tabla}", $datos)
                ->assertCreated();
        }

        $this->assertDatabaseCount($tabla, 2);
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('registros')]
    public function test_el_identificador_debe_ser_un_uuid(string $tabla, array $datos): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/{$tabla}", [...$datos, 'envio_id' => 'hola'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('envio_id');
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('registros')]
    public function test_al_corregir_no_cambia_el_identificador(string $tabla, array $datos): void
    {
        $colmena = Colmena::factory()->create();
        $datos['envio_id'] = (string) Str::uuid();
        $this->actingAs($colmena->apiario->user, 'sanctum');

        $id = $this->postJson("/api/colmenas/{$colmena->id}/{$tabla}", $datos)->json('id');
        $this->putJson("/api/{$tabla}/{$id}", [...$datos, 'envio_id' => (string) Str::uuid()])->assertOk();

        $this->assertDatabaseHas($tabla, ['id' => $id, 'envio_id' => $datos['envio_id']]);
    }

    public function test_un_envio_nuevo_del_mismo_tratamiento_en_curso_se_rechaza(): void
    {
        $colmena = Colmena::factory()->create();
        $datos = ['producto' => 'Apivar', 'fecha_inicio' => '2026-11-02'];
        $this->actingAs($colmena->apiario->user, 'sanctum');

        $this->postJson("/api/colmenas/{$colmena->id}/tratamientos", [...$datos, 'envio_id' => (string) Str::uuid()])->assertCreated();
        $this->postJson("/api/colmenas/{$colmena->id}/tratamientos", [...$datos, 'envio_id' => (string) Str::uuid()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('producto');
    }

    public function test_en_varias_colmenas_a_la_vez_se_descarta_el_identificador(): void
    {
        $apiario = Apiario::factory()->create();
        $colmenas = Colmena::factory()->count(2)->for($apiario)->create();

        $this->actingAs($apiario->user, 'sanctum')
            ->postJson("/api/apiarios/{$apiario->id}/tratamientos", [
                'producto' => 'Apivar',
                'fecha_inicio' => '2026-11-02',
                'colmenas' => $colmenas->modelKeys(),
                'envio_id' => (string) Str::uuid(),
            ])
            ->assertCreated();

        $this->assertDatabaseHas('tratamientos', ['colmena_id' => $colmenas[0]->id, 'envio_id' => null]);
    }
}
