<?php

namespace Database\Factories;

use App\Models\Tarea;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Tarea>
 */
class TareaFactory extends Factory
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
            'titulo' => fake()->randomElement(['Revisar la colmena', 'Comprobar la varroa', 'Preparar alimento']),
            'fecha' => fake()->dateTimeBetween('now', '+2 weeks')->format('Y-m-d'),
            'hecha' => false,
        ];
    }

    /**
     * Tarea ya hecha.
     */
    public function hecha(): static
    {
        return $this->state(fn (array $attributes) => ['hecha' => true]);
    }
}
