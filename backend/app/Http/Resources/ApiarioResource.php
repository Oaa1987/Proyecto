<?php

namespace App\Http\Resources;

use App\Models\Apiario;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Apiario tal como lo ve el apicultor en la lista y en su ficha.
 *
 * @mixin Apiario
 */
class ApiarioResource extends JsonResource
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
            'nombre' => $this->nombre,
            'ubicacion' => $this->ubicacion,
            'descripcion' => $this->descripcion,
            // Solo en la lista: lo añade withCount('colmenas') sin cargar las colmenas
            'colmenas_count' => $this->whenCounted('colmenas'),
            'colmenas' => ColmenaResource::collection($this->whenLoaded('colmenas')),
        ];
    }
}
