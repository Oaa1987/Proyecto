<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConsultaIA extends Model
{
    /**
     * Laravel buscaría la tabla "consulta_i_a_s", así que indicamos el nombre real.
     */
    protected $table = 'consultas_ia';

    /**
     * user_id no va aquí: lo pone la relación $user->consultasIa()->create().
     *
     * @var list<string>
     */
    protected $fillable = [
        'pregunta',
        'respuesta',
    ];

    /**
     * Usuario que hizo la pregunta.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
