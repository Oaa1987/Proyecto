<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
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
        'plan' => 'gratis',
        'usos_ia' => 0,
        'tareas_automaticas' => false,
        'avisos_base' => false,
        'email_verified_at' => null,
    ];

    /**
     * Usos de MaIA (preguntas y tareas) que tiene una cuenta gratis para probarla.
     */
    public const USOS_IA_GRATIS = 10;

    /**
     * Tope de una cuenta gratis: apiarios y colmenas (de todos sus apiarios y en cualquier estado).
     */
    public const APIARIOS_GRATIS = 1;

    public const COLMENAS_GRATIS = 20;

    /**
     * Se añade al JSON del usuario: el contador que ve en la página de MaIA.
     *
     * @var list<string>
     */
    protected $appends = ['usos_ia_restantes'];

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
            'avisos_base' => 'boolean',
            'usos_ia' => 'integer',
        ];
    }

    /**
     * Enlace del correo para confirmar el email. Caduca a las 24 horas.
     * Lleva el hash del email: si el usuario lo cambia, los enlaces anteriores dejan de valer.
     */
    public function enlaceVerificacion(): string
    {
        // Firma relativa (absolute: false): no depende del dominio, que puede variar tras el proxy de Cloud
        $firmada = URL::temporarySignedRoute('verification.verify', now()->addDay(), [
            'id' => $this->id,
            'hash' => sha1($this->email),
        ], absolute: false);

        // A la página de React, con los datos detrás de # para que no queden en los registros del servidor
        return rtrim(config('app.url'), '/').'/verificar-correo#'.parse_url($firmada, PHP_URL_QUERY);
    }

    public function esPremium(): bool
    {
        return $this->plan === 'premium';
    }

    /**
     * Usos de MaIA que le quedan; null si es premium (sin límite).
     */
    protected function usosIaRestantes(): Attribute
    {
        return Attribute::get(fn (): ?int => $this->esPremium() ? null : max(0, self::USOS_IA_GRATIS - $this->usos_ia));
    }

    /**
     * Gasta un uso de MaIA antes de llamarla. Devuelve false si a la cuenta gratis no le quedan.
     * Comprobar y sumar van en una sola consulta: dos peticiones a la vez no pueden pasarse del límite.
     */
    public function gastarUsoIa(): bool
    {
        if ($this->esPremium()) {
            return true;
        }

        $gastado = static::whereKey($this->id)->where('usos_ia', '<', self::USOS_IA_GRATIS)->increment('usos_ia') === 1;

        if ($gastado) {
            $this->usos_ia++; // el modelo en memoria, igual que la base de datos
        }

        return $gastado;
    }

    /**
     * Devuelve el uso si MaIA ha fallado: no se cobra lo que no ha respondido.
     */
    public function devolverUsoIa(): void
    {
        if (! $this->esPremium() && static::whereKey($this->id)->where('usos_ia', '>', 0)->decrement('usos_ia') === 1) {
            $this->usos_ia--;
        }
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
     * Inventario de la Base: láminas de cera, cuadros, botes, etiquetas...
     */
    public function materiales(): HasMany
    {
        return $this->hasMany(Material::class);
    }

    /**
     * Colmenas del usuario. No tienen user_id: se llega a ellas a través de sus apiarios.
     */
    public function colmenas(): HasManyThrough
    {
        return $this->hasManyThrough(Colmena::class, Apiario::class);
    }
}
