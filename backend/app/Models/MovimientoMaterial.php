<?php

namespace App\Models;

use Database\Factories\MovimientoMaterialFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Una entrada del historial de un material: cuánto cambió, cuánto quedó y por qué.
 * Solo se crea desde MaterialController; nunca se edita.
 */
class MovimientoMaterial extends Model
{
    /** @use HasFactory<MovimientoMaterialFactory> */
    use HasFactory;

    protected $table = 'movimientos_material';

    /**
     * Sin updated_at: un movimiento no se corrige.
     */
    const UPDATED_AT = null;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'cambio',
        'cantidad_final',
        'motivo',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cambio' => 'integer',
            'cantidad_final' => 'integer',
        ];
    }

    /**
     * Material al que pertenece el movimiento.
     */
    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }
}
