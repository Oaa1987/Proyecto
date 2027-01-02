<?php

namespace App\Http\Resources;

use App\Models\MovimientoMaterial;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Entrada del historial de un material de la Base.
 *
 * @mixin MovimientoMaterial
 */
class MovimientoMaterialResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cambio' => $this->cambio,
            'cantidad_final' => $this->cantidad_final,
            'motivo' => $this->motivo,
            'fecha' => $this->created_at,
        ];
    }
}
