<?php

namespace Database\Factories;

use App\Models\Material;
use App\Models\MovimientoMaterial;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MovimientoMaterial>
 */
class MovimientoMaterialFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'material_id' => Material::factory(),
            'cambio' => fake()->numberBetween(-5, 5),
            'cantidad_final' => fake()->numberBetween(0, 200),
            'motivo' => fake()->randomElement(['alta', 'ajuste', 'envasado', 'edicion']),
        ];
    }
}
