<?php

namespace Database\Factories;

use App\Models\Colmena;
use App\Models\Reina;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Reina>
 */
class ReinaFactory extends Factory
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
            'anio_nacimiento' => fake()->numberBetween(2022, 2026),
            'marcada' => false,
            'origen' => 'propia',
        ];
    }
}
