<?php

namespace App\Http\Resources;

use App\Models\Reina;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Reina de una colmena: la activa y las anteriores.
 *
 * @mixin Reina
 */
class ReinaResource extends JsonResource
{
    /**
     * Campos que la API devuelve: solo los que usa el frontend (nada de user_id ni updated_at).
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'anio_nacimiento' => $this->anio_nacimiento,
            'marcada' => $this->marcada,
            'color_marca' => $this->color_marca,
            'origen' => $this->origen,
            'activa' => $this->activa,
            'fecha_retirada' => $this->fecha_retirada?->toDateString(),
            // El historial filtra las reinas por la fecha en que se registraron
            'created_at' => $this->created_at->toDateString(),
        ];
    }
}
