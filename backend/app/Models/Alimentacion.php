<?php

namespace App\Models;

use Database\Factories\AlimentacionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alimentacion extends Model
{
    /** @use HasFactory<AlimentacionFactory> */
    use HasFactory;

    /**
     * Laravel pluraliza en inglés ("alimentacions"), así que indicamos el nombre real de la tabla.
     */
    protected $table = 'alimentaciones';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'fecha',
        'tipo',
        'cantidad',
        'unidad',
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
            // Sin hora ni zona horaria ("2026-11-04"): así el navegador no puede mover el día
            'fecha' => 'date:Y-m-d',
            // DECIMAL(6,2) llega de MySQL como texto ("2.50"); así el frontend siempre recibe "2.50"
            'cantidad' => 'decimal:2',
        ];
    }

    /**
     * Colmena alimentada.
     */
    public function colmena(): BelongsTo
    {
        return $this->belongsTo(Colmena::class);
    }
}
