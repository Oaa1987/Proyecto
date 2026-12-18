<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Revision extends Model
{
    /**
     * Laravel pluraliza en inglés ("revisions"), así que indicamos el nombre real de la tabla.
     */
    protected $table = 'revisiones';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'fecha',
        'reina_vista',
        'hay_puesta',
        'cuadros_cria',
        'cuadros_miel',
        'nivel_varroa',
        'temperamento',
        'estado_general',
        'observaciones',
        'dictada',
        'envio_id',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            // Sin hora ni zona horaria ("2026-11-02"): así el navegador no puede mover el día
            'fecha' => 'date:Y-m-d',
            // En MySQL se guardan como 0/1; así el frontend recibe true/false
            'reina_vista' => 'boolean',
            'hay_puesta' => 'boolean',
            'dictada' => 'boolean',
        ];
    }

    /**
     * Colmena revisada.
     */
    public function colmena(): BelongsTo
    {
        return $this->belongsTo(Colmena::class);
    }
}
