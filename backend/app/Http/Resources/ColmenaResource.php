<?php

namespace App\Http\Resources;

use App\Models\Colmena;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Colmena con, en su ficha, el apiario y los cuatro historiales.
 *
 * @mixin Colmena
 */
class ColmenaResource extends JsonResource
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
            'codigo' => $this->codigo,
            'tipo' => $this->tipo,
            'estado' => $this->estado,
            'fecha_alta' => $this->fecha_alta?->toDateString(),
            'notas' => $this->notas,
            // Solo id y nombre: es lo que se carga ('apiario:id,nombre') para el enlace de vuelta
            'apiario' => $this->whenLoaded('apiario', fn () => $this->apiario->only(['id', 'nombre'])),
            'revisiones' => RevisionResource::collection($this->whenLoaded('revisiones')),
            'tratamientos' => TratamientoResource::collection($this->whenLoaded('tratamientos')),
            'alimentaciones' => AlimentacionResource::collection($this->whenLoaded('alimentaciones')),
            'reinas' => ReinaResource::collection($this->whenLoaded('reinas')),
        ];
    }
}
