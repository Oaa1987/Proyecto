<?php

namespace App\Http\Resources;

use App\Models\Material;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Material del inventario de la Base.
 *
 * @mixin Material
 */
class MaterialResource extends JsonResource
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
            'grupo' => $this->grupo,
            'nombre' => $this->nombre,
            'medida' => $this->medida,
            'cantidad' => $this->cantidad,
            'minimo' => $this->minimo,
            'precio' => $this->precio,
            'proveedor' => $this->proveedor,
            'notas' => $this->notas,
        ];
    }
}
