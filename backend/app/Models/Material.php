<?php

namespace App\Models;

use Database\Factories\MaterialFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Material guardado en la Base (inventario). Una colmena de aquí es una caja vacía:
 * no tiene nada que ver con las colmenas de los apiarios (modelo Colmena).
 */
class Material extends Model
{
    /** @use HasFactory<MaterialFactory> */
    use HasFactory;

    /**
     * Laravel pluraliza en inglés ("materials"), así que indicamos el nombre real de la tabla.
     */
    protected $table = 'materiales';

    /**
     * user_id no está: lo pone la relación $user->materiales()->create(), nunca la petición.
     *
     * @var list<string>
     */
    protected $fillable = [
        'grupo',
        'nombre',
        'medida',
        'cantidad',
        'minimo',
        'precio',
        'proveedor',
        'notas',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cantidad' => 'integer',
            'minimo' => 'integer',
            // Se devuelve como texto («0.35») para no perder exactitud
            'precio' => 'decimal:2',
        ];
    }

    /**
     * Lo que marca «Queda poco»: cantidad en su mínimo o por debajo (sin mínimo nunca avisa).
     *
     * @param  Builder<Material>  $query
     */
    #[Scope]
    protected function bajos(Builder $query): void
    {
        $query->whereNotNull('minimo')->whereColumn('cantidad', '<=', 'minimo');
    }

    /**
     * Apicultor al que pertenece el material.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Historial de cambios de cantidad (MovimientoMaterial).
     */
    public function movimientos(): HasMany
    {
        return $this->hasMany(MovimientoMaterial::class);
    }
}
