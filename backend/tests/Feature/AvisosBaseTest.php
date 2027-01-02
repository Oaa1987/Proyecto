<?php

namespace Tests\Feature;

use App\Models\Material;
use App\Models\User;
use App\Notifications\QuedaPocoEnLaBase;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AvisosBaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_se_programa_cada_lunes_a_las_7_30(): void
    {
        $evento = collect(app(Schedule::class)->events())
            ->first(fn ($evento) => str_contains($evento->command, 'base:avisos'));

        $this->assertNotNull($evento);
        $this->assertSame('30 7 * * 1', $evento->expression);
    }

    public function test_el_usuario_enciende_y_apaga_el_aviso(): void
    {
        $user = User::factory()->create();

        $this->assertFalse($user->avisos_base);

        $this->actingAs($user, 'sanctum')->putJson('/api/materiales/avisos', ['activos' => true])
            ->assertOk()->assertExactJson(['avisos_base' => true]);
        $this->assertTrue($user->fresh()->avisos_base);

        $this->actingAs($user, 'sanctum')->putJson('/api/materiales/avisos', ['activos' => false])->assertOk();
        $this->assertFalse($user->fresh()->avisos_base);

        $this->actingAs($user, 'sanctum')->putJson('/api/materiales/avisos', ['activos' => 'quizá'])
            ->assertJsonValidationErrors('activos');
    }

    public function test_cambiar_el_aviso_exige_sesion(): void
    {
        $this->putJson('/api/materiales/avisos', ['activos' => true])->assertUnauthorized();
    }

    public function test_solo_avisa_a_quien_lo_ha_pedido_y_solo_con_su_material_bajo(): void
    {
        Notification::fake();
        $conAviso = User::factory()->create(['avisos_base' => true]);
        $sinAviso = User::factory()->create();
        $bajo = Material::factory()->for($conAviso)->create(['cantidad' => 3, 'minimo' => 5]);
        Material::factory()->for($conAviso)->create(['cantidad' => 20, 'minimo' => 5]);
        Material::factory()->for($conAviso)->create(['cantidad' => 0, 'minimo' => null]);
        Material::factory()->for($sinAviso)->create(['cantidad' => 0, 'minimo' => 5]);
        Material::factory()->create(['cantidad' => 0, 'minimo' => 5]); // de otro usuario

        $this->artisan('base:avisos')->assertSuccessful();

        Notification::assertSentTo($conAviso, QuedaPocoEnLaBase::class,
            fn (QuedaPocoEnLaBase $aviso) => $aviso->materiales->pluck('id')->all() === [$bajo->id]);
        Notification::assertCount(1);
    }

    public function test_no_avisa_sin_material_bajo_ni_con_el_email_sin_confirmar(): void
    {
        Notification::fake();
        $todoBien = User::factory()->create(['avisos_base' => true]);
        Material::factory()->for($todoBien)->create(['cantidad' => 20, 'minimo' => 5]);
        $sinConfirmar = User::factory()->unverified()->create(['avisos_base' => true]);
        Material::factory()->for($sinConfirmar)->create(['cantidad' => 0, 'minimo' => 5]);

        $this->artisan('base:avisos')->assertSuccessful();

        Notification::assertNothingSent();
    }

    public function test_el_correo_lista_el_material_y_enlaza_a_la_base(): void
    {
        $user = User::factory()->create();
        Material::factory()->for($user)->create(['nombre' => 'Tapas', 'medida' => null, 'cantidad' => 2, 'minimo' => 10]);

        $correo = (new QuedaPocoEnLaBase($user->materiales()->get()))->toMail($user);

        $this->assertSame('Queda poco material en tu Base', $correo->subject);
        $this->assertContains('- **Tapas**: quedan 2 (mínimo 10)', $correo->introLines);
        $this->assertStringEndsWith('/base', $correo->actionUrl);
    }
}
