<?php

namespace App\Models;

use Database\Factories\ColmenaFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Colmena extends Model
{
    /** @use HasFactory<ColmenaFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'codigo',
        'tipo',
        'estado',
        'fecha_alta',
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
            'fecha_alta' => 'date:Y-m-d', // Cambiamos a este formato para que no se equivoque.
        ];
    }

    /**
     * Apiario al que pertenece la colmena.
     */
    public function apiario(): BelongsTo
    {
        return $this->belongsTo(Apiario::class);
    }

    /**
     * Revisiones (inspecciones) de la colmena.
     */
    public function revisiones(): HasMany
    {
        return $this->hasMany(Revision::class);
    }

    /**
     * Tratamientos sanitarios de la colmena (FU-09).
     */
    public function tratamientos(): HasMany
    {
        return $this->hasMany(Tratamiento::class);
    }

    /**
     * Alimentaciones de la colmena (FU-09, RF-23).
     */
    public function alimentaciones(): HasMany
    {
        return $this->hasMany(Alimentacion::class);
    }

    /**
     * Reinas de la colmena: la activa y las anteriores (RF-17 y RF-18).
     */
    public function reinas(): HasMany
    {
        return $this->hasMany(Reina::class);
    }

    /**
     * La revisión más reciente (por fecha; si hay dos el mismo día, la última creada). Para las alertas del panel.
     */
    public function ultimaRevision(): HasOne
    {
        return $this->hasOne(Revision::class)->latestOfMany(['fecha', 'id']);
    }

    /**
     * La reina que vive ahora en la colmena (las retiradas tienen activa = false).
     */
    public function reinaActiva(): HasOne
    {
        return $this->hasOne(Reina::class)->where('activa', true);
    }
}
