<?php

namespace Tests\Feature;

use App\Models\Tarea;
use App\Models\User;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TareasSemanalesTest extends TestCase
{
    use RefreshDatabase;

    public function test_se_programa_cada_lunes_a_las_7(): void
    {
        $evento = collect(app(Schedule::class)->events())
            ->first(fn ($evento) => str_contains($evento->command, 'tareas:semanales'));

        $this->assertNotNull($evento);
        $this->assertSame('0 7 * * 1', $evento->expression);
    }

    public function test_solo_crea_tareas_a_quien_lo_ha_pedido(): void
    {
        $conAutomaticas = User::factory()->create(['tareas_automaticas' => true]);
        $sinAutomaticas = User::factory()->create();
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['openrouter.ai/*' => Http::response(['choices' => [['message' => ['content' => '[{"titulo": "Revisar reservas"}]']]]])]);

        $this->artisan('tareas:semanales')->assertSuccessful();

        $this->assertSame(['Revisar reservas'], $conAutomaticas->tareas()->pluck('titulo')->all());
        $this->assertSame(0, $sinAutomaticas->tareas()->count());
        Http::assertSentCount(1);
    }

    public function test_no_crea_tareas_a_un_admin_aunque_tenga_el_interruptor_encendido(): void
    {
        $admin = User::factory()->admin()->create(['tareas_automaticas' => true]);
        Http::fake();

        $this->artisan('tareas:semanales')->assertSuccessful();

        $this->assertSame(0, $admin->tareas()->count());
        Http::assertNothingSent();
    }

    public function test_no_llama_a_la_ia_si_el_email_esta_sin_confirmar(): void
    {
        $user = User::factory()->unverified()->create(['tareas_automaticas' => true]);
        Http::fake();

        $this->artisan('tareas:semanales')->assertSuccessful();

        $this->assertSame(0, $user->fresh()->usos_ia);
        Http::assertNothingSent();
    }

    public function test_si_falla_con_un_usuario_sigue_con_los_demas(): void
    {
        $primero = User::factory()->create(['tareas_automaticas' => true]);
        $segundo = User::factory()->create(['tareas_automaticas' => true]);
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fakeSequence('openrouter.ai/*')
            ->push('Error del servicio', 500)
            ->push(['choices' => [['message' => ['content' => '[{"titulo": "Tratar la varroa"}]']]]]);

        $this->artisan('tareas:semanales')->assertSuccessful();

        $this->assertSame(0, $primero->tareas()->count());
        $this->assertSame(1, $segundo->tareas()->count());
        // Al que le falló no se le cobra el uso; al otro, sí
        $this->assertSame(0, $primero->fresh()->usos_ia);
        $this->assertSame(1, $segundo->fresh()->usos_ia);
    }

    public function test_una_cuenta_gratis_sin_usos_se_queda_sin_tareas_automaticas(): void
    {
        $sinUsos = User::factory()->create(['tareas_automaticas' => true, 'usos_ia' => User::USOS_IA_GRATIS]);
        $premium = User::factory()->premium()->create(['tareas_automaticas' => true, 'usos_ia' => User::USOS_IA_GRATIS]);
        config(['services.openrouter.key' => 'clave-de-prueba']);
        Http::fake(['openrouter.ai/*' => Http::response(['choices' => [['message' => ['content' => '[{"titulo": "Revisar reservas"}]']]]])]);

        $this->artisan('tareas:semanales')->assertSuccessful();

        $this->assertSame(0, $sinUsos->tareas()->count());
        $this->assertSame(1, $premium->tareas()->count());
        Http::assertSentCount(1);
    }

    public function test_con_el_tope_lleno_no_llama_a_la_ia(): void
    {
        $user = User::factory()->create(['tareas_automaticas' => true]);
        Tarea::factory()->for($user)->count(50)->create();
        Http::fake();

        $this->artisan('tareas:semanales')->assertSuccessful();

        Http::assertNothingSent();
        $this->assertSame(50, $user->tareas()->count());
    }
}
