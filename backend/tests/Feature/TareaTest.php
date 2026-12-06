<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Tarea;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TareaTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Hace de OpenRouter: responde con este texto como si lo hubiera escrito la IA.
     */
    private function iaResponde(string $texto): void
    {
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['openrouter.ai/*' => Http::response(['choices' => [['message' => ['content' => $texto]]]])]);
    }

    public function test_maia_crea_tareas_y_descarta_lo_que_no_vale(): void
    {
        $user = User::factory()->create();
        $mia = Colmena::factory()->for(Apiario::factory()->for($user))->create(['codigo' => 'S-01']);
        $ajena = Colmena::factory()->create();

        // Como hacen muchos modelos: el JSON dentro de un bloque ```json y con una frase delante
        $this->iaResponde("Aquí tienes:\n```json\n".json_encode([
            ['titulo' => 'Revisar S-01', 'detalle' => 'Hace un mes que no se revisa', 'fecha' => '2026-11-25', 'colmena_id' => $mia->id],
            ['titulo' => 'Tratar la colmena de otro', 'detalle' => null, 'fecha' => 'mañana', 'colmena_id' => $ajena->id],
            ['titulo' => '', 'detalle' => 'Sin título: se descarta', 'fecha' => null, 'colmena_id' => null],
        ])."\n```");

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar', ['peticion' => '¿Qué hago esta semana?'])
            ->assertCreated()
            ->assertJsonCount(2)
            ->assertJsonPath('0.colmena.codigo', 'S-01');

        $this->assertDatabaseHas('tareas', ['user_id' => $user->id, 'titulo' => 'Revisar S-01', 'colmena_id' => $mia->id, 'fecha' => '2026-11-25', 'hecha' => false]);
        // La colmena de otro usuario y la fecha que no es una fecha no se guardan: la tarea se queda general
        $this->assertDatabaseHas('tareas', ['user_id' => $user->id, 'titulo' => 'Tratar la colmena de otro', 'colmena_id' => null, 'fecha' => null]);
        $this->assertDatabaseCount('tareas', 2);
    }

    public function test_la_ia_recibe_la_peticion_y_mis_colmenas(): void
    {
        $user = User::factory()->create();
        Colmena::factory()->for(Apiario::factory()->for($user))->create(['codigo' => 'MIA-1']);
        Colmena::factory()->create(['codigo' => 'AJENA-1']);
        $this->iaResponde('[]');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar', ['peticion' => 'Prepara la invernada'])
            ->assertCreated()
            ->assertJsonCount(0);

        Http::assertSent(function ($request): bool {
            $sistema = $request['messages'][0]['content'];

            return $request['messages'][1]['content'] === 'Prepara la invernada'
                && str_contains($sistema, 'MIA-1') && ! str_contains($sistema, 'AJENA-1');
        });
    }

    public function test_la_ia_recibe_mis_pendientes_para_no_repetirlas(): void
    {
        $user = User::factory()->create();
        Tarea::factory()->for($user)->create(['titulo' => 'Unir S-03 con S-01']);
        Tarea::factory()->for($user)->hecha()->create(['titulo' => 'Ya hecha']);
        Tarea::factory()->create(['titulo' => 'Tarea de otro']);
        $this->iaResponde('[]');

        $this->actingAs($user, 'sanctum')->postJson('/api/tareas/generar')->assertCreated();

        Http::assertSent(function ($request): bool {
            $sistema = $request['messages'][0]['content'];

            return str_contains($sistema, '- Unir S-03 con S-01')
                && ! str_contains($sistema, 'Ya hecha') && ! str_contains($sistema, 'Tarea de otro');
        });
    }

    public function test_como_mucho_5_tareas_y_cada_una_de_una_colmena_distinta(): void
    {
        $user = User::factory()->create();
        $colmenas = Colmena::factory()->count(6)->for(Apiario::factory()->for($user))->create();

        $propuestas = [
            ['titulo' => 'Revisar la primera', 'colmena_id' => $colmenas[0]->id],
            ['titulo' => 'Tratar la primera otra vez', 'colmena_id' => $colmenas[0]->id],
            ['titulo' => 'Comprar candi', 'colmena_id' => null],
            ['titulo' => 'Limpiar el apiario', 'colmena_id' => null],
        ];
        foreach ($colmenas->slice(1) as $colmena) {
            $propuestas[] = ['titulo' => 'Revisar '.$colmena->codigo, 'colmena_id' => $colmena->id];
        }
        $this->iaResponde(json_encode($propuestas));

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertCreated()
            ->assertJsonCount(5);

        // La colmena repetida sobra; las generales (sin colmena) no cuentan como repetidas
        $this->assertDatabaseMissing('tareas', ['titulo' => 'Tratar la primera otra vez']);
        $this->assertDatabaseHas('tareas', ['titulo' => 'Limpiar el apiario']);
        $this->assertDatabaseCount('tareas', 5);
    }

    public function test_con_50_pendientes_no_llama_a_la_ia_ni_guarda_mas(): void
    {
        $user = User::factory()->create();
        Tarea::factory()->for($user)->count(50)->create();
        Http::fake();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertUnprocessable();

        Http::assertNothingSent();
        $this->assertDatabaseCount('tareas', 50);
    }

    public function test_si_queda_poco_hueco_solo_guarda_las_que_caben(): void
    {
        $user = User::factory()->create();
        Tarea::factory()->for($user)->count(49)->create();
        $this->iaResponde(json_encode([
            ['titulo' => 'Cabe'], ['titulo' => 'No cabe'],
        ]));

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertCreated()
            ->assertJsonCount(1);

        $this->assertDatabaseCount('tareas', 50);
    }

    public function test_si_la_ia_no_devuelve_una_lista_da_503_y_no_guarda_nada(): void
    {
        $this->iaResponde('Lo siento, no puedo ayudarte con eso.');

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertServiceUnavailable();

        $this->assertDatabaseCount('tareas', 0);
    }

    public function test_si_la_ia_no_contesta_a_tiempo_da_503_y_devuelve_el_uso(): void
    {
        config(['services.openrouter.key' => 'clave-de-prueba']);
        // Lo que pasa cuando se acaba el timeout de 19 s: la conexión falla
        Http::fake(['openrouter.ai/*' => Http::failedConnection()]);
        $user = User::factory()->create(['plan' => 'gratis']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertServiceUnavailable();

        $this->assertSame(0, $user->fresh()->usos_ia);
        $this->assertDatabaseCount('tareas', 0);
    }

    public function test_fuera_de_produccion_sin_clave_crea_tareas_de_prueba(): void
    {
        config(['services.openrouter.key' => null]);
        Http::fake();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/tareas/generar')
            ->assertCreated()
            ->assertJsonCount(2);

        Http::assertNothingSent();
    }

    public function test_la_lista_separa_pendientes_y_hechas_y_solo_trae_las_mias(): void
    {
        $user = User::factory()->create();
        Tarea::factory()->for($user)->create(['titulo' => 'Sin fecha', 'fecha' => null]);
        Tarea::factory()->for($user)->create(['titulo' => 'Urgente', 'fecha' => '2026-11-23']);
        Tarea::factory()->for($user)->hecha()->create(['titulo' => 'Ya hecha']);
        Tarea::factory()->create(['titulo' => 'De otro']);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/tareas')
            ->assertOk()
            // Las que tienen fecha primero; las que no, al final
            ->assertJsonPath('pendientes.0.titulo', 'Urgente')
            ->assertJsonPath('pendientes.1.titulo', 'Sin fecha')
            ->assertJsonCount(2, 'pendientes')
            ->assertJsonPath('hechas.0.titulo', 'Ya hecha')
            ->assertJsonCount(1, 'hechas')
            ->assertDontSee('De otro');
    }

    public function test_las_pendientes_salen_por_apiario_y_colmena(): void
    {
        $user = User::factory()->create();
        $souto = Apiario::factory()->for($user)->create(['nombre' => 'Souto']);
        $breixo = Apiario::factory()->for($user)->create(['nombre' => 'Breixo']);
        $s02 = Colmena::factory()->for($souto)->create(['codigo' => 'S-02']);
        $s01 = Colmena::factory()->for($souto)->create(['codigo' => 'S-01']);
        $b01 = Colmena::factory()->for($breixo)->create(['codigo' => 'B-01']);

        // Creadas desordenadas, y la más urgente es la que no tiene colmena
        Tarea::factory()->for($user)->create(['titulo' => 'Sin colmena', 'colmena_id' => null, 'fecha' => '2026-11-20']);
        Tarea::factory()->for($user)->create(['titulo' => 'S-02', 'colmena_id' => $s02->id, 'fecha' => '2026-11-21']);
        Tarea::factory()->for($user)->create(['titulo' => 'S-01 tarde', 'colmena_id' => $s01->id, 'fecha' => '2026-12-20']);
        Tarea::factory()->for($user)->create(['titulo' => 'S-01 pronto', 'colmena_id' => $s01->id, 'fecha' => '2026-12-01']);
        Tarea::factory()->for($user)->create(['titulo' => 'B-01', 'colmena_id' => $b01->id, 'fecha' => null]);

        $titulos = $this->actingAs($user, 'sanctum')->getJson('/api/tareas')->assertOk()->json('pendientes.*.titulo');

        $this->assertSame(['B-01', 'S-01 pronto', 'S-01 tarde', 'S-02', 'Sin colmena'], $titulos);
    }

    public function test_marca_una_tarea_como_hecha_y_la_devuelve_a_pendientes(): void
    {
        $tarea = Tarea::factory()->create();

        $this->actingAs($tarea->user, 'sanctum')
            ->patchJson("/api/tareas/{$tarea->id}", ['hecha' => true])
            ->assertOk()
            ->assertJsonPath('hecha', true);
        $this->assertTrue($tarea->fresh()->hecha);

        $this->actingAs($tarea->user, 'sanctum')
            ->patchJson("/api/tareas/{$tarea->id}", ['hecha' => false])
            ->assertOk();
        $this->assertFalse($tarea->fresh()->hecha);
    }

    public function test_un_usuario_ajeno_no_puede_marcar_ni_borrar_la_tarea(): void
    {
        $tarea = Tarea::factory()->create();
        $ajeno = User::factory()->create();

        // 404 y no 403: al ajeno se le responde como si la tarea no existiera
        $this->actingAs($ajeno, 'sanctum')
            ->patchJson("/api/tareas/{$tarea->id}", ['hecha' => true])
            ->assertNotFound();
        $this->actingAs($ajeno, 'sanctum')
            ->deleteJson("/api/tareas/{$tarea->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('tareas', ['id' => $tarea->id, 'hecha' => false]);
    }

    public function test_el_dueno_borra_su_tarea(): void
    {
        $tarea = Tarea::factory()->create();

        $this->actingAs($tarea->user, 'sanctum')
            ->deleteJson("/api/tareas/{$tarea->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('tareas', ['id' => $tarea->id]);
    }

    public function test_al_borrar_la_colmena_la_tarea_se_queda_sin_colmena(): void
    {
        $colmena = Colmena::factory()->create();
        $tarea = Tarea::factory()->for($colmena->apiario->user)->create(['colmena_id' => $colmena->id]);

        $colmena->delete();

        $this->assertNull($tarea->fresh()->colmena_id);
    }

    public function test_sin_sesion_no_hay_tareas(): void
    {
        $this->getJson('/api/tareas')->assertUnauthorized();
        $this->postJson('/api/tareas/generar')->assertUnauthorized();
        $this->putJson('/api/tareas/automaticas', ['activas' => true])->assertUnauthorized();
    }

    public function test_las_tareas_automaticas_empiezan_apagadas_y_se_encienden(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')->getJson('/api/tareas')->assertJsonPath('automaticas', false);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/tareas/automaticas', ['activas' => true])
            ->assertOk()
            ->assertJsonPath('automaticas', true);

        $this->assertTrue($user->fresh()->tareas_automaticas);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/tareas/automaticas', ['activas' => 'quizás'])
            ->assertJsonValidationErrors('activas');
    }

    public function test_cambiar_el_perfil_no_toca_las_tareas_automaticas(): void
    {
        $user = User::factory()->create(['password' => 'secreta-123']);

        // Aunque se cuele el campo en otro formulario de la cuenta, no se guarda
        $this->actingAs($user, 'sanctum')->putJson('/api/user', [
            'name' => 'Otro nombre', 'email' => $user->email, 'current_password' => 'secreta-123', 'tareas_automaticas' => true,
        ])->assertOk();

        $this->assertFalse($user->fresh()->tareas_automaticas);
    }
}
