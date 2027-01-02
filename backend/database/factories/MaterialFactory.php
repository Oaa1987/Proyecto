<?php

namespace Database\Factories;

use App\Models\Material;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Material>
 */
class MaterialFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'grupo' => 'colmenar',
            'nombre' => fake()->randomElement(['Láminas de cera', 'Cuadros', 'Colmenas', 'Núcleos']),
            'medida' => fake()->randomElement(['Layens', 'Langstroth', 'Dadant']),
            'cantidad' => fake()->numberBetween(0, 200),
        ];
    }
}
