<?php

namespace Tests\Feature;

use App\Models\Colmena;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Corregir y borrar los registros del historial de una colmena: revisiones, tratamientos, alimentaciones y reinas.
 */
class HistorialTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Cada recurso: [ruta, tabla, cómo crear un registro, datos válidos para corregirlo, un campo no válido].
     *
     * @return array<string, array{string, string, callable(Colmena): Model, array<string, mixed>, array<string, mixed>}>
     */
    public static function recursos(): array
    {
        return [
            'revisión' => [
                'revisiones', 'revisiones',
                fn (Colmena $colmena) => $colmena->revisiones()->create(['fecha' => today()->toDateString()]),
                ['fecha' => today()->toDateString(), 'nivel_varroa' => 'alto'],
                ['fecha' => today()->addDay()->toDateString()],
            ],
            'tratamiento' => [
                'tratamientos', 'tratamientos',
                fn (Colmena $colmena) => $colmena->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => today()->toDateString()]),
                ['producto' => 'Apivar', 'fecha_inicio' => today()->subDay()->toDateString(), 'dosis' => '2 tiras'],
                ['fecha_inicio' => today()->addDay()->toDateString()],
            ],
            'alimentación' => [
                'alimentaciones', 'alimentaciones',
                fn (Colmena $colmena) => $colmena->alimentaciones()->create(['fecha' => today()->toDateString(), 'tipo' => 'candy', 'cantidad' => 1]),
                ['fecha' => today()->toDateString(), 'tipo' => 'candy', 'cantidad' => 2.5],
                ['cantidad' => 0],
            ],
            'reina' => [
                'reinas', 'reinas',
                fn (Colmena $colmena) => $colmena->reinas()->create([]),
                ['anio_nacimiento' => 2024, 'marcada' => true, 'color_marca' => 'amarillo'],
                ['color_marca' => 'morado'],
            ],
        ];
    }

    /**
     * @param  callable(Colmena): Model  $crear
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('recursos')]
    public function test_el_dueno_corrige_un_registro(string $ruta, string $tabla, callable $crear, array $datos): void
    {
        $colmena = Colmena::factory()->create();
        $registro = $crear($colmena);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/{$ruta}/{$registro->id}", $datos)
            ->assertOk();

        // Se comprueba un campo que no es fecha (las fechas se guardan con hora según la base de datos)
        $campo = array_key_last($datos);
        $this->assertDatabaseHas($tabla, ['id' => $registro->id, $campo => $datos[$campo]]);
    }

    /**
     * @param  callable(Colmena): Model  $crear
     */
    #[DataProvider('recursos')]
    public function test_el_dueno_borra_un_registro(string $ruta, string $tabla, callable $crear): void
    {
        $colmena = Colmena::factory()->create();
        $registro = $crear($colmena);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->deleteJson("/api/{$ruta}/{$registro->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing($tabla, ['id' => $registro->id]);
    }

    /**
     * @param  callable(Colmena): Model  $crear
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('recursos')]
    public function test_otro_usuario_recibe_404_al_corregir_o_borrar(string $ruta, string $tabla, callable $crear, array $datos): void
    {
        $registro = $crear(Colmena::factory()->create());

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->putJson("/api/{$ruta}/{$registro->id}", $datos)->assertNotFound();
        $this->deleteJson("/api/{$ruta}/{$registro->id}")->assertNotFound();

        $this->assertDatabaseHas($tabla, ['id' => $registro->id]);
    }

    /**
     * @param  callable(Colmena): Model  $crear
     * @param  array<string, mixed>  $datos
     */
    #[DataProvider('recursos')]
    public function test_el_admin_recibe_403(string $ruta, string $tabla, callable $crear, array $datos): void
    {
        $registro = $crear(Colmena::factory()->create());

        $this->actingAs(User::factory()->admin()->create(), 'sanctum');
        $this->putJson("/api/{$ruta}/{$registro->id}", $datos)->assertForbidden();
        $this->deleteJson("/api/{$ruta}/{$registro->id}")->assertForbidden();

        $this->assertDatabaseHas($tabla, ['id' => $registro->id]);
    }

    /**
     * @param  callable(Colmena): Model  $crear
     * @param  array<string, mixed>  $datos
     * @param  array<string, mixed>  $noValido
     */
    #[DataProvider('recursos')]
    public function test_con_datos_no_validos_responde_422(string $ruta, string $tabla, callable $crear, array $datos, array $noValido): void
    {
        $colmena = Colmena::factory()->create();
        $registro = $crear($colmena);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/{$ruta}/{$registro->id}", [...$datos, ...$noValido])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(array_key_first($noValido));
    }

    public function test_el_historial_de_una_colmena_muerta_se_puede_corregir(): void
    {
        $colmena = Colmena::factory()->create(['estado' => 'muerta']);
        $alimentacion = $colmena->alimentaciones()->create(['fecha' => today()->toDateString(), 'tipo' => 'candy', 'cantidad' => 1]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->putJson("/api/alimentaciones/{$alimentacion->id}", ['fecha' => today()->toDateString(), 'tipo' => 'polen', 'cantidad' => 1])
            ->assertOk()
            ->assertJsonPath('tipo', 'polen');
    }

    public function test_un_tratamiento_en_curso_se_corrige_sin_chocar_consigo_mismo_pero_si_con_otro(): void
    {
        $colmena = Colmena::factory()->create();
        $apivar = $colmena->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => today()->toDateString()]);
        $colmena->tratamientos()->create(['producto' => 'Oxálico', 'fecha_inicio' => today()->toDateString()]);
        $this->actingAs($colmena->apiario->user, 'sanctum');

        // Mismo producto que ya tenía: no es un duplicado
        $this->putJson("/api/tratamientos/{$apivar->id}", ['producto' => 'Apivar', 'fecha_inicio' => today()->toDateString()])
            ->assertOk();

        // El producto de otro tratamiento en curso de la colmena: sí lo es
        $this->putJson("/api/tratamientos/{$apivar->id}", ['producto' => 'Oxálico', 'fecha_inicio' => today()->toDateString()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('producto');
    }

    public function test_al_borrar_la_reina_activa_la_colmena_se_queda_sin_reina_activa(): void
    {
        $colmena = Colmena::factory()->create();
        // activa no está en $fillable (solo la cambia ReinaController::store), de ahí forceFill
        $anterior = $colmena->reinas()->create([])->forceFill(['activa' => false]);
        $anterior->save();
        $activa = $colmena->reinas()->create([]);

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->deleteJson("/api/reinas/{$activa->id}")
            ->assertNoContent();

        $this->assertFalse($anterior->refresh()->activa);
    }
}
