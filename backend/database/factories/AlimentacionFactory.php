<?php

namespace Database\Factories;

use App\Models\Alimentacion;
use App\Models\Colmena;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Alimentacion>
 */
class AlimentacionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'colmena_id' => Colmena::factory(),
            'fecha' => fake()->dateTimeBetween('-3 months')->format('Y-m-d'),
            'tipo' => fake()->randomElement(['jarabe_1_1', 'jarabe_2_1', 'candy', 'polen', 'otro']),
            'cantidad' => fake()->randomFloat(2, 0.5, 5),
            'unidad' => 'kg',
        ];
    }
}
