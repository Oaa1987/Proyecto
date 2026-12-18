<?php

namespace App\Http\Requests;

use App\Models\Colmena;
use App\Models\Tratamiento;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Query\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreTratamientoRequest extends FormRequest
{
    /**
     * Solo el dueño de la colmena; si es de otro, 404 (como si no existiera).
     */
    public function authorize(): Response
    {
        return Gate::inspect('cuidar', $this->colmena());
    }

    /**
     * La colmena del tratamiento. Al crear viene en la ruta; UpdateTratamientoRequest la saca del tratamiento.
     */
    protected function colmena(): Colmena
    {
        return $this->route('colmena');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'producto' => [
                'required', 'string', 'max:100',
                // Único entre los tratamientos EN CURSO de esta colmena (sin fin o con fin futuro).
                // El where interior agrupa el OR entre paréntesis para no salirse de la colmena
                Rule::unique('tratamientos')->where(fn (Builder $consulta) => $consulta
                    ->where('colmena_id', $this->colmena()->id)
                    ->where(fn (Builder $enCurso) => $enCurso->whereNull('fecha_fin')->orWhere('fecha_fin', '>', today())))
                    // Ni al corregirlo ni al repetir su envío choca consigo mismo
                    ->ignore($this->route('tratamiento') ?? $this->yaGuardado()),
            ],
            'materia_activa' => ['nullable', 'string', 'max:100'],
            // Los mismos valores que el enum de la migración
            'motivo' => ['sometimes', Rule::in(['varroa', 'nosemosis', 'loque', 'otro'])],
            'dosis' => ['nullable', 'string', 'max:50'],
            'fecha_inicio' => ['required', 'date', 'before_or_equal:today'],
            // Sin fecha de fin o con un fin previsto futuro = en curso; no puede ser anterior al inicio
            'fecha_fin' => ['nullable', 'date', 'after_or_equal:fecha_inicio'],
            'observaciones' => ['nullable', 'string', 'max:2000'],
            // Solo al crear en una colmena: al corregir o en varias a la vez se descarta
            'envio_id' => [Rule::excludeIf(! $this->route('colmena')), 'nullable', 'uuid'],
        ];
    }

    /**
     * El tratamiento que ya guardó este mismo envío, si se está repitiendo. Sin ignorarlo, la regla
     * "ya hay uno en curso" rechazaría la repetición.
     */
    private function yaGuardado(): ?Tratamiento
    {
        return $this->filled('envio_id')
            ? $this->route('colmena')?->tratamientos()->firstWhere('envio_id', $this->input('envio_id'))
            : null;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'producto.unique' => 'Esta colmena ya tiene un tratamiento en curso con ese producto. Finalízalo antes de abrir otro.',
            'fecha_inicio.before_or_equal' => 'La fecha de inicio no puede ser posterior a hoy.',
            'fecha_fin.after_or_equal' => 'La fecha de fin no puede ser anterior a la de inicio.',
        ];
    }
}
