<?php

namespace App\Http\Resources;

use App\Models\Alimentacion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Alimentación (jarabe, candy...) dada a una colmena.
 *
 * @mixin Alimentacion
 */
class AlimentacionResource extends JsonResource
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
            'fecha' => $this->fecha->toDateString(),
            'tipo' => $this->tipo,
            // Texto con dos decimales ("2.50"), por el cast decimal:2
            'cantidad' => $this->cantidad,
            'unidad' => $this->unidad,
            'observaciones' => $this->observaciones,
        ];
    }
}
