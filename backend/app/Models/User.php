<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * Valores por defecto, los mismos que en la migración, para el usuario recién creado en memoria.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'rol' => 'apicultor',
        'tareas_automaticas' => false,
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'tareas_automaticas' => 'boolean',
        ];
    }

    /**
     * Apiarios que pertenecen al usuario.
     */
    public function apiarios(): HasMany
    {
        return $this->hasMany(Apiario::class);
    }

    /**
     * Preguntas que el usuario ha hecho al asistente de IA (RF-30).
     */
    public function consultasIa(): HasMany
    {
        return $this->hasMany(ConsultaIA::class);
    }

    /**
     * Tareas del usuario: las que le propone MaIA a partir de sus colmenas.
     */
    public function tareas(): HasMany
    {
        return $this->hasMany(Tarea::class);
    }

    /**
     * Colmenas del usuario. No tienen user_id: se llega a ellas a través de sus apiarios.
     */
    public function colmenas(): HasManyThrough
    {
        return $this->hasManyThrough(Colmena::class, Apiario::class);
    }
}
