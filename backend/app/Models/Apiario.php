<?php

namespace App\Models;

use Database\Factories\ApiarioFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Apiario extends Model
{
    /** @use HasFactory<ApiarioFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'nombre',
        'ubicacion',
        'latitud',
        'longitud',
        'descripcion',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'latitud' => 'float',
            'longitud' => 'float',
        ];
    }

    /**
     * Usuario (apicultor) propietario del apiario.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Colmenas del apiario.
     */
    public function colmenas(): HasMany
    {
        return $this->hasMany(Colmena::class);
    }

    /**
     * Tratamientos de todas las colmenas del apiario (RF-28). Se llega a ellos a través de las colmenas.
     */
    public function tratamientos(): HasManyThrough
    {
        return $this->hasManyThrough(Tratamiento::class, Colmena::class);
    }
}
