<?php

namespace App\Http\Resources;

use App\Models\Revision;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Revisión (inspección) de una colmena.
 *
 * @mixin Revision
 */
class RevisionResource extends JsonResource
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
            'reina_vista' => $this->reina_vista,
            'hay_puesta' => $this->hay_puesta,
            'cuadros_cria' => $this->cuadros_cria,
            'cuadros_miel' => $this->cuadros_miel,
            'nivel_varroa' => $this->nivel_varroa,
            'temperamento' => $this->temperamento,
            'estado_general' => $this->estado_general,
            'observaciones' => $this->observaciones,
            // Solo en la lista de dictadas, que carga la colmena y su apiario: "S-01 · Apiario do Souto"
            'colmena' => $this->whenLoaded('colmena', fn () => [
                'id' => $this->colmena->id,
                'codigo' => $this->colmena->codigo,
                'apiario' => $this->colmena->apiario->only(['id', 'nombre']),
            ]),
        ];
    }
}
