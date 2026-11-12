<?php

namespace App\Http\Requests;

use App\Models\Colmena;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTratamientosApiarioRequest extends StoreTratamientoRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('apiario'));
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Todas las reglas del padre; las claves repetidas de abajo las sustituyen
            ...parent::rules(),
            // Sin el unique del padre: aquí no hay una colmena, sino varias (se comprueba en after)
            'producto' => ['required', 'string', 'max:100'],
            'colmenas' => ['required', 'array', 'min:1'],
            // Cada id, una vez y solo de ESTE apiario: impide colar colmenas de otro apicultor y no estar muertas ni vendidas (no se pueden tratar).
            'colmenas.*' => ['integer', 'distinct', Rule::exists('colmenas', 'id')->where('apiario_id', $this->route('apiario')->id)->whereNotIn('estado', ['muerta', 'vendida'])],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                // Si ya hay errores (ids que no existen, producto vacío...), no seguimos
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $ocupadas = Colmena::whereIn('id', $this->input('colmenas'))
                    ->whereHas('tratamientos', fn ($tratamiento) => $tratamiento
                        ->where('producto', $this->input('producto'))
                        ->where(fn ($enCurso) => $enCurso->whereNull('fecha_fin')->orWhere('fecha_fin', '>', today())))
                    ->pluck('codigo');

                if ($ocupadas->isNotEmpty()) {
                    $validator->errors()->add('colmenas', 'Ya tienen este producto en curso: '.$ocupadas->join(', ').'. Quítalas o finaliza antes su tratamiento.');
                }
            },
        ];
    }
}
