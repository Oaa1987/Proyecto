<?php

namespace App\Http\Resources;

use App\Models\Tratamiento;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Tratamiento sanitario de una colmena.
 *
 * @mixin Tratamiento
 */
class TratamientoResource extends JsonResource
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
            'producto' => $this->producto,
            'materia_activa' => $this->materia_activa,
            'motivo' => $this->motivo,
            'dosis' => $this->dosis,
            'fecha_inicio' => $this->fecha_inicio->toDateString(),
            'fecha_fin' => $this->fecha_fin?->toDateString(),
            'observaciones' => $this->observaciones,
            // En el registro del apiario (RF-28) se carga 'colmena:id,codigo' para saber de cuál es
            'colmena' => $this->whenLoaded('colmena', fn () => $this->colmena->only(['id', 'codigo'])),
        ];
    }
}
