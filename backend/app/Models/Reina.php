<?php

namespace App\Models;

use Database\Factories\ReinaFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reina extends Model
{
    /** @use HasFactory<ReinaFactory> */
    use HasFactory;

    /**
     * activa y fecha_retirada no van aquí: las cambia el controlador al sustituir la reina, nunca el formulario.
     *
     * @var list<string>
     */
    protected $fillable = [
        'anio_nacimiento',
        'marcada',
        'color_marca',
        'origen',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime:Y-m-d',
            'marcada' => 'boolean',
            'activa' => 'boolean',
            'fecha_retirada' => 'date:Y-m-d',
        ];
    }

    /**
     * Colmena en la que vive (o vivió) la reina.
     */
    public function colmena(): BelongsTo
    {
        return $this->belongsTo(Colmena::class);
    }
}
