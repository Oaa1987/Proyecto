<?php

namespace Database\Factories;

use App\Models\Apiario;
use App\Models\Colmena;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Colmena>
 */
class ColmenaFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'apiario_id' => Apiario::factory(),
            'codigo' => fake()->unique()->bothify('C-##'),
        ];
    }
}
