<?php

namespace App\Http\Resources;

use App\Models\Tarea;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Tarea del apicultor, con la colmena y su apiario si la tiene.
 *
 * @mixin Tarea
 */
class TareaResource extends JsonResource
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
            'titulo' => $this->titulo,
            'detalle' => $this->detalle,
            'fecha' => $this->fecha?->toDateString(),
            'hecha' => $this->hecha,
            // Se carga 'colmena:id,apiario_id,codigo' y 'colmena.apiario:id,nombre' para "S-01 · Apiario do Souto"
            'colmena' => $this->whenLoaded('colmena', fn () => $this->colmena ? [
                'id' => $this->colmena->id,
                'codigo' => $this->colmena->codigo,
                'apiario' => $this->colmena->apiario->only(['id', 'nombre']),
            ] : null),
        ];
    }
}
