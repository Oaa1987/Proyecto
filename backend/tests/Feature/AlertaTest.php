<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\Reina;
use App\Models\Tarea;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class AlertaTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Colmena activa con una revisión reciente y en buen estado: por sí sola no da ninguna alerta.
     *
     * @param  array<string, mixed>  $revision
     */
    private function colmenaRevisada(array $revision = [], array $colmena = []): Colmena
    {
        $nueva = Colmena::factory()->create(['estado' => 'activa', ...$colmena]);
        $nueva->revisiones()->create([
            'fecha' => today()->subDays(5)->toDateString(),
            'reina_vista' => true,
            'hay_puesta' => true,
            ...$revision,
        ]);

        return $nueva;
    }

    private function alertasDe(User $user): TestResponse
    {
        return $this->actingAs($user, 'sanctum')->getJson('/api/alertas')->assertOk();
    }

    /**
     * @return list<string>
     */
    private function tipos(TestResponse $respuesta): array
    {
        return array_column($respuesta->json(), 'tipo');
    }

    public function test_sin_nada_pendiente_no_hay_alertas(): void
    {
        $colmena = $this->colmenaRevisada();

        $this->alertasDe($colmena->apiario->user)->assertExactJson([]);
    }

    public function test_avisa_de_colmenas_sin_revisar_en_30_dias_o_nunca_revisadas(): void
    {
        $antigua = $this->colmenaRevisada(['fecha' => today()->subDays(31)->toDateString()]);
        Colmena::factory()->for($antigua->apiario)->create(['estado' => 'activa']); // nunca revisada
        Colmena::factory()->for($antigua->apiario)->create(['estado' => 'muerta']); // las muertas no avisan

        $respuesta = $this->alertasDe($antigua->apiario->user);

        $this->assertSame(['sin_revisar', 'sin_revisar'], $this->tipos($respuesta));
        $respuesta->assertJsonFragment(['enlace' => '/colmenas/'.$antigua->id, 'nivel' => 'alta']);
    }

    public function test_avisa_de_varroa_alta_solo_si_es_la_ultima_revision(): void
    {
        $alta = $this->colmenaRevisada(['nivel_varroa' => 'alto']);
        $curada = $this->colmenaRevisada(['nivel_varroa' => 'alto', 'fecha' => today()->subDays(20)->toDateString()], ['apiario_id' => $alta->apiario_id]);
        $curada->revisiones()->create(['fecha' => today()->subDays(2)->toDateString(), 'reina_vista' => true, 'hay_puesta' => true, 'nivel_varroa' => 'bajo']);

        $respuesta = $this->alertasDe($alta->apiario->user);

        $this->assertSame(['varroa_alta'], $this->tipos($respuesta));
        $respuesta->assertJsonFragment(['enlace' => '/colmenas/'.$alta->id]);
    }

    public function test_avisa_de_colmenas_huerfanas(): void
    {
        $colmena = $this->colmenaRevisada([], ['estado' => 'huerfana']);

        $this->assertSame(['huerfana'], $this->tipos($this->alertasDe($colmena->apiario->user)));
    }

    public function test_avisa_de_tareas_vencidas_o_para_hoy_sin_hacer(): void
    {
        $user = User::factory()->create();
        Tarea::factory()->for($user)->create(['fecha' => today()->subDay()->toDateString()]);
        Tarea::factory()->for($user)->create(['fecha' => today()->toDateString()]);
        Tarea::factory()->for($user)->create(['fecha' => today()->subDay()->toDateString(), 'hecha' => true]);
        Tarea::factory()->for($user)->create(['fecha' => today()->addDay()->toDateString()]);

        $this->alertasDe($user)->assertExactJson([[
            'tipo' => 'tareas_vencidas',
            'nivel' => 'alta',
            'apiario' => null,
            'colmena' => null,
            'texto' => 'Tienes 2 tareas vencidas o para hoy.',
            'enlace' => '/asistente-ia',
        ]]);
    }

    public function test_avisa_de_tratamientos_que_terminan_en_los_proximos_3_dias(): void
    {
        $colmena = $this->colmenaRevisada();
        $colmena->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => today()->subWeeks(6)->toDateString(), 'fecha_fin' => today()->addDays(3)->toDateString()]);
        $colmena->tratamientos()->create(['producto' => 'Oxálico', 'fecha_inicio' => today()->subWeeks(6)->toDateString(), 'fecha_fin' => today()->addDays(4)->toDateString()]);
        $colmena->tratamientos()->create(['producto' => 'Timol', 'fecha_inicio' => today()->subWeeks(6)->toDateString(), 'fecha_fin' => today()->subDay()->toDateString()]);

        $respuesta = $this->alertasDe($colmena->apiario->user);

        $this->assertSame(['tratamiento_termina'], $this->tipos($respuesta));
        // Apiario y colmena van en sus propios campos (columnas de la tabla), no dentro del texto
        $respuesta->assertJsonFragment([
            'nivel' => 'media',
            'apiario' => $colmena->apiario->nombre,
            'colmena' => $colmena->codigo,
            'texto' => 'El tratamiento Apivar termina el '.today()->addDays(3)->format('d/m').': recuerda retirarlo.',
        ]);
    }

    public function test_avisa_si_la_ultima_revision_fue_mala_o_sin_reina_ni_puesta(): void
    {
        $mala = $this->colmenaRevisada(['estado_general' => 'malo']);
        $this->colmenaRevisada(['reina_vista' => false, 'hay_puesta' => false], ['apiario_id' => $mala->apiario_id]);

        $this->assertSame(['estado_malo', 'sin_reina_ni_puesta'], $this->tipos($this->alertasDe($mala->apiario->user)));
    }

    public function test_avisa_de_reinas_activas_de_3_anios_o_mas(): void
    {
        $vieja = $this->colmenaRevisada();
        Reina::factory()->for($vieja)->create(['anio_nacimiento' => today()->year - 3]);
        Reina::factory()->for($vieja)->create(['anio_nacimiento' => today()->year - 5, 'activa' => false, 'fecha_retirada' => today()->subYear()->toDateString()]);
        $joven = $this->colmenaRevisada([], ['apiario_id' => $vieja->apiario_id]);
        Reina::factory()->for($joven)->create(['anio_nacimiento' => today()->year - 2]);

        $respuesta = $this->alertasDe($vieja->apiario->user);

        $this->assertSame(['reina_vieja'], $this->tipos($respuesta));
        $respuesta->assertJsonFragment(['nivel' => 'baja', 'enlace' => '/colmenas/'.$vieja->id]);
    }

    public function test_la_cuenta_gratuita_al_limite_no_recibe_alertas_de_limites(): void
    {
        // Los límites se ven en Perfil y en MaIA: la tabla de alertas es solo para el colmenar y las tareas
        $user = User::factory()->create();
        $user->forceFill(['usos_ia' => User::USOS_IA_GRATIS])->save();
        $apiario = Apiario::factory()->for($user)->create();
        Colmena::factory()->count(User::COLMENAS_GRATIS)->for($apiario)->create(['estado' => 'vendida']);

        $this->alertasDe($user)->assertExactJson([]);
    }

    public function test_las_alertas_van_de_mas_a_menos_urgentes(): void
    {
        $colmena = $this->colmenaRevisada(['estado_general' => 'malo', 'nivel_varroa' => 'alto']);
        Reina::factory()->for($colmena)->create(['anio_nacimiento' => today()->year - 4]);

        $respuesta = $this->alertasDe($colmena->apiario->user);

        $this->assertSame(['alta', 'media', 'baja'], array_column($respuesta->json(), 'nivel'));
    }

    public function test_no_salen_alertas_de_otros_usuarios(): void
    {
        $ajena = Colmena::factory()->create(['estado' => 'huerfana']);
        Tarea::factory()->for($ajena->apiario->user)->create(['fecha' => today()->subDay()->toDateString()]);

        $this->alertasDe(User::factory()->create())->assertExactJson([]);
    }

    public function test_hace_falta_iniciar_sesion(): void
    {
        $this->getJson('/api/alertas')->assertUnauthorized();
    }
}
