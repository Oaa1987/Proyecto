<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tratamiento extends Model
{
    // Sin $table: Laravel añade una "s" a "tratamiento" y acierta con "tratamientos"

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'producto',
        'materia_activa',
        'motivo',
        'dosis',
        'fecha_inicio',
        'fecha_fin',
        'observaciones',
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
            // Sin hora ni zona horaria ("2026-11-03"): así el navegador no puede mover el día
            'fecha_inicio' => 'date:Y-m-d',
            'fecha_fin' => 'date:Y-m-d',
        ];
    }

    /**
     * Colmena tratada.
     */
    public function colmena(): BelongsTo
    {
        return $this->belongsTo(Colmena::class);
    }
}
