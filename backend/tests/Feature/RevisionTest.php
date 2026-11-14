<?php

namespace Tests\Feature;

use App\Models\Colmena;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RevisionTest extends TestCase
{
    use RefreshDatabase;

    public function test_el_dueno_registra_una_revision(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/revisiones", ['fecha' => today()->toDateString(), 'nivel_varroa' => 'bajo'])
            ->assertCreated()
            ->assertJsonPath('estado_general', 'bueno'); // valor por defecto de la migración

        $this->assertDatabaseHas('revisiones', ['colmena_id' => $colmena->id, 'nivel_varroa' => 'bajo']);
    }

    public function test_no_se_registra_una_revision_con_fecha_futura(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs($colmena->apiario->user, 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/revisiones", ['fecha' => today()->addDay()->toDateString()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('fecha');
    }

    public function test_no_se_revisa_la_colmena_de_otro(): void
    {
        $colmena = Colmena::factory()->create();

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->postJson("/api/colmenas/{$colmena->id}/revisiones", ['fecha' => today()->toDateString()])
            ->assertNotFound();

        $this->assertDatabaseCount('revisiones', 0);
    }
}
