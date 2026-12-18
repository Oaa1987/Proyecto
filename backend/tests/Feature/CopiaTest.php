<?php

namespace Tests\Feature;

use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CopiaTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_copia_trae_lo_mismo_que_la_ficha_de_cada_colmena_y_solo_lo_mio(): void
    {
        $apiario = Apiario::factory()->create();
        $colmena = Colmena::factory()->for($apiario)->create();
        $colmena->tratamientos()->create(['producto' => 'Oxálico', 'fecha_inicio' => '2026-01-10']);
        $colmena->tratamientos()->create(['producto' => 'Apivar', 'fecha_inicio' => '2026-09-01']);
        Colmena::factory()->create(); // de otro usuario

        $this->actingAs($apiario->user, 'sanctum');
        $ficha = $this->getJson("/api/colmenas/{$colmena->id}")->assertOk()->json();
        unset($ficha['apiario']); // en la copia, la colmena ya va dentro de su apiario

        $this->getJson('/api/copia')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $apiario->id)
            ->assertJsonPath('0.colmenas_count', 1)
            ->assertJsonPath('0.colmenas', [$ficha]);
    }

    public function test_el_numero_de_consultas_no_crece_con_las_colmenas(): void
    {
        $apiario = Apiario::factory()->create();
        Colmena::factory()->for($apiario)->create();
        $this->actingAs($apiario->user, 'sanctum');

        $contar = function (): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->getJson('/api/copia')->assertOk();

            return count(DB::getQueryLog());
        };

        $conUna = $contar();
        Colmena::factory()->count(5)->for($apiario)->create();

        $this->assertSame($conUna, $contar());
    }

    public function test_sin_token_no_hay_copia(): void
    {
        $this->getJson('/api/copia')->assertUnauthorized();
    }
}
