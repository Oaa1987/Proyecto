<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Material;
use App\Models\User;
use App\Services\AsistenteIAService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Mockery;
use Mockery\MockInterface;
use RuntimeException;
use Tests\TestCase;

class AsistenteTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_consulta_respondida_se_guarda_para_el_usuario(): void
    {
        // Servicio falso: no llama a OpenRouter (ni gasta créditos ni necesita red)
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->once()->with('¿Cuándo trato la varroa?', Mockery::type('string'))->andReturn('En otoño.');
        });
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => '¿Cuándo trato la varroa?'])
            ->assertOk()
            ->assertJsonPath('respuesta', 'En otoño.');

        $this->assertDatabaseHas('consultas_ia', [
            'user_id' => $user->id,
            'pregunta' => '¿Cuándo trato la varroa?',
            'respuesta' => 'En otoño.',
        ]);
    }

    public function test_si_la_ia_falla_no_se_guarda_nada(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andThrow(new RuntimeException('Sin red'));
        });

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertServiceUnavailable();

        $this->assertDatabaseCount('consultas_ia', 0);
    }

    public function test_ninguna_peticion_a_maia_pasa_de_300_caracteres_y_no_gasta_uso(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldNotReceive('preguntar', 'generarTareas', 'interpretarRevision');
        });
        $user = User::factory()->create();
        $largo = str_repeat('a', 301);

        $this->actingAs($user, 'sanctum');
        $this->postJson('/api/asistente', ['pregunta' => $largo])->assertJsonValidationErrors('pregunta');
        $this->postJson('/api/tareas/generar', ['peticion' => $largo])->assertJsonValidationErrors('peticion');
        $this->postJson('/api/asistente/revision', ['dictado' => $largo])->assertJsonValidationErrors('dictado');

        $this->assertSame(0, $user->fresh()->usos_ia);
    }

    public function test_la_cuenta_gratis_gasta_un_uso_por_consulta(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andReturn('Vale.');
        });
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertOk();
        $this->assertSame(1, $user->fresh()->usos_ia);
        $this->getJson('/api/user')->assertJsonPath('usos_ia_restantes', User::USOS_IA_GRATIS - 1);
    }

    public function test_si_la_ia_falla_no_se_gasta_el_uso(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andThrow(new RuntimeException('Sin red'));
        });
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertServiceUnavailable();

        $this->assertSame(0, $user->fresh()->usos_ia);
    }

    public function test_sin_usos_la_cuenta_gratis_no_llama_a_la_ia_ni_para_preguntar_ni_para_tareas(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldNotReceive('preguntar');
            $mock->shouldNotReceive('generarTareas');
        });
        $user = User::factory()->create();
        $user->forceFill(['usos_ia' => User::USOS_IA_GRATIS])->save();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertForbidden()
            ->assertJsonPath('message', AsistenteIAService::MENSAJE_SIN_USOS);
        $this->postJson('/api/tareas/generar')->assertForbidden();

        $this->assertSame(User::USOS_IA_GRATIS, $user->fresh()->usos_ia);
    }

    public function test_la_cuenta_premium_no_tiene_limite_ni_gasta_usos(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andReturn('Vale.');
        });
        $user = User::factory()->premium()->create();
        $user->forceFill(['usos_ia' => User::USOS_IA_GRATIS])->save();

        $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertOk();

        $this->assertSame(User::USOS_IA_GRATIS, $user->fresh()->usos_ia);
        $this->getJson('/api/user')->assertJsonPath('usos_ia_restantes', null);
    }

    public function test_en_produccion_sin_clave_de_ia_da_503_y_no_guarda_nada(): void
    {
        $this->app['env'] = 'production';
        config(['services.openrouter.key' => null]);
        Http::fake();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertServiceUnavailable();

        Http::assertNothingSent();
        $this->assertDatabaseCount('consultas_ia', 0);
    }

    public function test_fuera_de_produccion_sin_clave_de_ia_responde_en_modo_prueba(): void
    {
        config(['services.openrouter.key' => null]);

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertOk()
            ->assertJsonPath('respuesta', 'Modo prueba (no hay clave de IA en el .env). Has preguntado: Hola');
    }

    public function test_la_ia_recibe_mis_colmenas_pero_no_las_de_otros_ni_mis_datos_personales(): void
    {
        // Clave falsa para salir del modo prueba; Http::fake hace de OpenRouter y guarda lo que le llega
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['*' => Http::response(['choices' => [['message' => ['content' => 'Vale.']]]])]);

        $apiario = Apiario::factory()->create(['ubicacion' => 'Ribeira Sacra']);
        Colmena::factory()->for($apiario)->create(['codigo' => 'MIA-01']);
        Colmena::factory()->create(['codigo' => 'AJENA-99']); // de otro usuario
        $user = $apiario->user;

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => '¿Qué colmenas tengo?'])
            ->assertOk();

        // Revisamos el mensaje "system" que se envió a la IA
        Http::assertSent(function (Request $peticion) use ($user): bool {
            $contexto = $peticion['messages'][0]['content'];

            return str_contains($contexto, 'MIA-01')
                && ! str_contains($contexto, 'AJENA-99')
                && ! str_contains($contexto, $user->email)
                && ! str_contains($contexto, 'Ribeira Sacra');
        });
    }

    public function test_la_ia_recibe_mi_inventario_sin_notas_pero_no_el_de_otros(): void
    {
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['*' => Http::response(['choices' => [['message' => ['content' => 'Vale.']]]])]);

        $user = User::factory()->create();
        Material::factory()->for($user)->create(['nombre' => 'Botes de cristal', 'cantidad' => 40, 'notas' => 'En el garaje']);
        Material::factory()->create(['nombre' => 'Material ajeno']); // de otro usuario

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => '¿Cuántos botes me quedan?'])
            ->assertOk();

        Http::assertSent(function (Request $peticion): bool {
            $contexto = $peticion['messages'][0]['content'];

            return str_contains($contexto, 'Botes de cristal')
                && str_contains($contexto, '"cantidad":40')
                && ! str_contains($contexto, 'En el garaje')
                && ! str_contains($contexto, 'Material ajeno');
        });
    }

    public function test_el_usuario_ve_sus_consultas_anteriores_pero_no_las_de_otros(): void
    {
        $user = User::factory()->create();
        $user->consultasIa()->create(['pregunta' => 'Mi pregunta', 'respuesta' => 'Mi respuesta']);
        User::factory()->create()->consultasIa()->create(['pregunta' => 'Pregunta ajena', 'respuesta' => 'X']);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/asistente')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.pregunta', 'Mi pregunta');
    }

    public function test_el_historial_trae_solo_las_10_consultas_mas_recientes(): void
    {
        $user = User::factory()->create();
        foreach (range(1, 12) as $numero) {
            // Un minuto entre cada una: con la misma hora, latest() no sabría cuál va antes
            $this->travel(1)->minutes();
            $user->consultasIa()->create(['pregunta' => "Pregunta {$numero}", 'respuesta' => 'R']);
        }

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/asistente')
            ->assertOk()
            ->assertJsonCount(10)
            ->assertJsonPath('0.pregunta', 'Pregunta 12')
            ->assertJsonPath('9.pregunta', 'Pregunta 3');
    }

    public function test_la_respuesta_trae_el_id_de_la_consulta_guardada(): void
    {
        $this->partialMock(AsistenteIAService::class, function (MockInterface $mock): void {
            $mock->shouldReceive('preguntar')->andReturn('En otoño.');
        });
        $user = User::factory()->create();

        $id = $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente', ['pregunta' => 'Hola'])
            ->assertOk()
            ->json('id');

        $this->assertSame($user->consultasIa()->value('id'), $id);
    }

    public function test_el_usuario_borra_su_consulta_pero_no_la_de_otro(): void
    {
        $user = User::factory()->create();
        $mia = $user->consultasIa()->create(['pregunta' => 'Mía', 'respuesta' => 'R']);
        $ajena = User::factory()->create()->consultasIa()->create(['pregunta' => 'Ajena', 'respuesta' => 'R']);

        $this->actingAs($user, 'sanctum');
        $this->deleteJson("/api/asistente/{$mia->id}")->assertNoContent();
        // La de otro usuario responde como si no existiera
        $this->deleteJson("/api/asistente/{$ajena->id}")->assertNotFound();

        $this->assertDatabaseMissing('consultas_ia', ['id' => $mia->id]);
        $this->assertDatabaseHas('consultas_ia', ['id' => $ajena->id]);
    }
}
