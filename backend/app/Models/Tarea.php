<?php

namespace App\Models;

use Database\Factories\TareaFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tarea extends Model
{
    /** @use HasFactory<TareaFactory> */
    use HasFactory;

    // Sin $table: Laravel añade una "s" a "tarea" y acierta con "tareas"

    /**
     * user_id no está: lo pone la relación $user->tareas()->create(), nunca la petición.
     *
     * @var list<string>
     */
    protected $fillable = [
        'colmena_id',
        'titulo',
        'detalle',
        'fecha',
        'hecha',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            // Sin hora ni zona horaria ("2026-11-22"): así el navegador no puede mover el día
            'fecha' => 'date:Y-m-d',
            'hecha' => 'boolean',
        ];
    }

    /**
     * Apicultor al que pertenece la tarea.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Colmena a la que se refiere, si es de una en concreto.
     */
    public function colmena(): BelongsTo
    {
        return $this->belongsTo(Colmena::class);
    }
}
