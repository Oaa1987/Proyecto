<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class RevisionPorVozTest extends TestCase
{
    use RefreshDatabase;

    /**
     * OpenRouter falso que contesta con el texto dado (clave falsa para salir del modo prueba).
     */
    private function iaResponde(string $texto): void
    {
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['openrouter.ai/*' => Http::response(['choices' => [['message' => ['content' => $texto]]]])]);
    }

    public function test_interpreta_el_dictado_y_descarta_lo_que_no_vale(): void
    {
        $colmena = Colmena::factory()->create(['codigo' => 'S-01']);
        $this->iaResponde('Aquí tienes: {"colmena_id": '.$colmena->id.', "fecha": "2020-05-01", "reina_vista": true, '
            .'"hay_puesta": "sí", "cuadros_cria": 6, "cuadros_miel": 99, "nivel_varroa": "Bajo", '
            .'"temperamento": "furiosa", "estado_general": "regular", "observaciones": "Falta espacio"}');

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson('/api/asistente/revision', ['dictado' => 'S-01, reina vista, seis de cría'])
            ->assertOk()
            ->assertJsonPath('colmenas', [['id' => $colmena->id, 'codigo' => 'S-01', 'apiario' => $colmena->apiario->nombre]])
            ->assertExactJsonStructure(['propuesta', 'colmenas'])
            ->assertJsonPath('propuesta', [
                'colmena_id' => $colmena->id,
                'fecha' => '2020-05-01',
                'reina_vista' => true,
                'hay_puesta' => false,      // "sí" no es un booleano
                'cuadros_cria' => 6,
                'cuadros_miel' => null,     // fuera de 0-30
                'nivel_varroa' => 'bajo',
                'temperamento' => null,     // no está en la lista
                'estado_general' => 'regular',
                'observaciones' => 'Falta espacio',
            ]);
    }

    public function test_una_colmena_de_otro_usuario_o_una_fecha_futura_no_pasan(): void
    {
        $mia = Colmena::factory()->create();
        $ajena = Colmena::factory()->create();
        $this->iaResponde('{"colmena_id": '.$ajena->id.', "fecha": "2999-01-01"}');

        $this->actingAs($mia->apiario->user, 'sanctum')
            ->postJson('/api/asistente/revision', ['dictado' => 'la otra'])
            ->assertOk()
            ->assertJsonPath('propuesta.colmena_id', null)
            ->assertJsonPath('propuesta.fecha', today()->toDateString()) // fecha futura → hoy
            ->assertJsonPath('propuesta.estado_general', 'bueno');
    }

    public function test_sin_clave_responde_en_modo_prueba_con_la_primera_colmena(): void
    {
        config(['services.openrouter.key' => null]);
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson('/api/asistente/revision', ['dictado' => 'Todo bien'])
            ->assertOk()
            ->assertJsonPath('propuesta.colmena_id', $colmena->id)
            ->assertJsonPath('propuesta.observaciones', 'Modo prueba. Has dicho: Todo bien');
    }

    public function test_gasta_un_uso_y_sin_usos_no_llama_a_la_ia(): void
    {
        $this->iaResponde('{"colmena_id": null}');
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')->postJson('/api/asistente/revision', ['dictado' => 'Hola'])->assertOk();
        $this->assertSame(1, $user->fresh()->usos_ia);

        $user->forceFill(['usos_ia' => User::USOS_IA_GRATIS])->save();

        $this->postJson('/api/asistente/revision', ['dictado' => 'Hola'])->assertForbidden();
        Http::assertSentCount(1); // solo la primera llegó a la IA
    }

    public function test_si_la_ia_no_devuelve_un_objeto_da_503_y_devuelve_el_uso(): void
    {
        Log::spy();
        $this->iaResponde('No sé de qué colmena hablas.');
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/asistente/revision', ['dictado' => 'Hola'])
            ->assertServiceUnavailable();

        $this->assertSame(0, $user->fresh()->usos_ia);
        // El log anota el fallo, pero no el texto de la IA (podría repetir lo dictado)
        Log::shouldHaveReceived('error')->once()->withArgs(fn (string $mensaje): bool => ! str_contains($mensaje, 'colmena'));
    }

    public function test_comparte_el_limite_de_10_por_minuto_con_las_demas_llamadas_a_maia(): void
    {
        config(['services.openrouter.key' => null]); // modo prueba: no sale nada a internet
        $user = User::factory()->premium()->create(); // sin tope de usos: solo cuenta el límite por minuto

        for ($i = 0; $i < 10; $i++) {
            $this->actingAs($user, 'sanctum')->postJson('/api/asistente', ['pregunta' => 'Hola'])->assertOk();
        }

        $this->postJson('/api/asistente/revision', ['dictado' => 'Hola'])->assertTooManyRequests();
    }

    public function test_el_dictado_es_obligatorio(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson('/api/asistente/revision', ['dictado' => ''])
            ->assertJsonValidationErrors('dictado');
    }

    public function test_la_revision_confirmada_se_guarda_como_dictada(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/revisiones", ['fecha' => today()->toDateString(), 'dictada' => true])
            ->assertCreated();

        $this->assertDatabaseHas('revisiones', ['colmena_id' => $colmena->id, 'dictada' => true]);
    }

    public function test_el_registro_solo_enseña_mis_revisiones_dictadas(): void
    {
        $apiario = Apiario::factory()->create(['nombre' => 'Do Souto']);
        $colmena = Colmena::factory()->for($apiario)->create(['codigo' => 'S-01']);
        $colmena->revisiones()->create(['fecha' => today(), 'dictada' => true, 'observaciones' => 'Dictada']);
        $colmena->revisiones()->create(['fecha' => today(), 'observaciones' => 'A mano']);
        Colmena::factory()->create()->revisiones()->create(['fecha' => today(), 'dictada' => true]); // de otro

        $this->actingAs($apiario->user, 'sanctum')
            ->getJson('/api/revisiones/dictadas')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.observaciones', 'Dictada')
            ->assertJsonPath('0.colmena.codigo', 'S-01')
            ->assertJsonPath('0.colmena.apiario.nombre', 'Do Souto');
    }

    public function test_sin_sesion_no_se_puede(): void
    {
        $this->postJson('/api/asistente/revision', ['dictado' => 'Hola'])->assertUnauthorized();
        $this->getJson('/api/revisiones/dictadas')->assertUnauthorized();
    }
}
